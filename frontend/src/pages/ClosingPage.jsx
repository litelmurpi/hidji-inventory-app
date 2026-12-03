import { useEffect, useMemo, useState } from 'react'
import { AlertCircle, CheckCircle2, Search } from 'lucide-react'
import StaffNavbar from '../components/StaffNavbar.jsx'
import { useAuth } from '../context/useAuth.js'
import { ApiError, ApiNetworkError, apiRequest } from '../services/api.js'

const fallbackIngredients = [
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

function normalizeIngredients(response) {
  const records = Array.isArray(response)
    ? response
    : response?.ingredients || response?.data?.ingredients || response?.data || response?.items

  if (!Array.isArray(records)) {
    throw new Error('Format daftar bahan baku dari server tidak dikenali.')
  }

  return records.map((ingredient) => {
    const id = ingredient.id || ingredient.ingredient_id || ingredient.material_id
    const name = ingredient.name || ingredient.ingredient_name || ingredient.material_name
    const unit = ingredient.unit || ingredient.standard_unit
    const currentStock = Number(
      ingredient.current_stock ?? ingredient.currentStock ?? ingredient.stock ?? 0,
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

function ClosingPage() {
  const { user } = useAuth()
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

    function showFallback() {
      if (active) setIngredients(fallbackIngredients)
    }

    async function loadIngredients() {
      if (user?.auth_mode === 'demo') {
        showFallback()
        setLoadingIngredients(false)
        return
      }

      try {
        const response = await apiRequest('/ingredients')
        const ingredientList = normalizeIngredients(response)
        if (active) {
          setIngredients(ingredientList)
          setPageError('')
        }
      } catch (error) {
        const canUseFallback = error instanceof ApiNetworkError ||
          (error instanceof ApiError && error.status === 404)

        if (active && canUseFallback) {
          showFallback()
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
  }, [user?.auth_mode])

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

  function setActualQuantity(ingredientId, value) {
    setActualQuantities((current) => ({ ...current, [ingredientId]: value }))
    setNotice(null)
  }

  function renderVariance(ingredient) {
    const variance = getVariance(ingredient)
    if (variance === null) return <span className="text-sm text-[#8C827C]">-</span>
    if (variance === 0) {
      return (
        <span className="inline-flex rounded-full bg-[#EAEFE8] px-2.5 py-1 text-xs font-semibold text-[#2E523A]">
          Sesuai
        </span>
      )
    }
    if (variance < 0) {
      return (
        <span className="inline-flex rounded-full bg-red-50 px-2.5 py-1 text-xs font-semibold text-red-700">
          {formatQuantity(variance)} {ingredient.unit}
        </span>
      )
    }
    return (
      <span className="inline-flex rounded-full bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-800">
        +{formatQuantity(variance)} {ingredient.unit}
      </span>
    )
  }

  async function saveClosing() {
    if (submitting || filledCount === 0) return

    const closingItems = ingredients
      .filter((ingredient) => (
        actualQuantities[ingredient.id] !== undefined &&
        actualQuantities[ingredient.id] !== ''
      ))
      .map((ingredient) => {
        const actualQuantity = Number(actualQuantities[ingredient.id])
        return {
          ingredient_id: ingredient.id,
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
      closed_at: new Date().toISOString(),
      notes: notes.trim(),
      items: closingItems,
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
        closingItems.map((item) => [item.ingredient_id, item.actual_qty]),
      )
      setIngredients((current) => current.map((ingredient) => (
        actualByIngredient.has(ingredient.id)
          ? { ...ingredient, currentStock: actualByIngredient.get(ingredient.id) }
          : ingredient
      )))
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
    <div className="min-h-screen bg-[#FAF8F5] text-[#291D1A]">
      <StaffNavbar title="Closing Stok" />
      <main className="mx-auto max-w-6xl px-4 pb-10 pt-6 sm:px-6">
        <header className="mb-6 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div>
            <h1 className="text-2xl font-bold text-[#4A1C12]">Closing Stok Harian</h1>
            <p className="mt-1 text-sm text-[#6E625E]">
              Hitung dan sesuaikan stok fisik bahan baku sebelum tutup kedai
            </p>
          </div>
          <p className="text-sm font-medium text-[#6E625E]">{formattedDate}</p>
        </header>

        {pageError && (
          <div className="mb-5 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800" role="alert">
            <AlertCircle aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
            <span>{pageError}</span>
          </div>
        )}

        <section className="overflow-hidden rounded-2xl border border-[#E5DFD7] bg-white shadow-sm">
          <div className="border-b border-[#E5DFD7] p-4 sm:p-5">
            <label className="relative block w-full sm:max-w-sm" htmlFor="ingredient-search">
              <Search aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[#8C827C]" />
              <input
                className="w-full rounded-xl border border-[#E5DFD7] bg-white py-2.5 pl-9 pr-3 text-sm text-[#291D1A] outline-none placeholder:text-[#8C827C] focus:border-[#4A7C59] focus:ring-4 focus:ring-[#4A7C59]/15"
                id="ingredient-search"
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Cari nama bahan..."
                type="search"
                value={search}
              />
            </label>
          </div>

          {loadingIngredients ? (
            <p className="px-5 py-10 text-center text-sm text-[#6E625E]">Memuat daftar bahan baku...</p>
          ) : !filteredIngredients.length ? (
            <p className="px-5 py-10 text-center text-sm text-[#6E625E]">
              {ingredients.length ? 'Bahan baku tidak ditemukan.' : 'Belum ada data bahan baku.'}
            </p>
          ) : (
            <>
              <div className="hidden overflow-x-auto md:block">
                <table className="w-full min-w-[760px] text-left">
                  <thead className="bg-[#FAF8F5] text-xs font-semibold uppercase tracking-wide text-[#6E625E]">
                    <tr>
                      <th className="px-5 py-3" scope="col">Bahan Baku</th>
                      <th className="px-4 py-3" scope="col">Stok Sistem</th>
                      <th className="px-4 py-3" scope="col">Stok Fisik Aktual</th>
                      <th className="px-4 py-3" scope="col">Selisih</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E5DFD7]">
                    {filteredIngredients.map((ingredient) => (
                      <tr key={ingredient.id}>
                        <th className="px-5 py-4 text-left font-medium" scope="row">
                          <span className="block text-sm text-[#291D1A]">{ingredient.name}</span>
                          <span className="mt-1 inline-flex rounded-full bg-[#FAF8F5] px-2 py-0.5 text-[11px] font-medium text-[#6E625E]">
                            {ingredient.id}
                          </span>
                        </th>
                        <td className="whitespace-nowrap px-4 py-4 text-sm text-[#6E625E]">
                          {formatQuantity(ingredient.currentStock)} {ingredient.unit}
                        </td>
                        <td className="px-4 py-4">
                          <div className="flex min-w-[250px] items-center gap-2">
                            <div className="flex min-w-0 flex-1 items-center overflow-hidden rounded-lg border border-[#E5DFD7] focus-within:border-[#4A7C59] focus-within:ring-2 focus-within:ring-[#4A7C59]/15">
                              <input
                                aria-label={`Stok fisik ${ingredient.name}`}
                                className="min-w-0 flex-1 border-0 bg-transparent px-3 py-2 text-sm text-[#291D1A] outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
                                min="0"
                                onChange={(event) => setActualQuantity(ingredient.id, event.target.value)}
                                step="any"
                                type="number"
                                value={actualQuantities[ingredient.id] ?? ''}
                              />
                              <span className="select-none border-l border-[#E5DFD7] bg-[#FAF8F5] px-3 py-2 text-xs text-[#6E625E]">
                                {ingredient.unit}
                              </span>
                            </div>
                            <button
                              className="shrink-0 rounded-lg border border-[#4A7C59]/20 px-2.5 py-2 text-xs font-semibold text-[#365C41] transition-colors hover:bg-[#EAEFE8]"
                              onClick={() => setActualQuantity(ingredient.id, String(ingredient.currentStock))}
                              type="button"
                            >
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

              <ul className="divide-y divide-[#E5DFD7] md:hidden">
                {filteredIngredients.map((ingredient) => (
                  <li className="space-y-3 p-4" key={ingredient.id}>
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-sm font-semibold text-[#291D1A]">{ingredient.name}</p>
                        <span className="mt-1 inline-flex rounded-full bg-[#FAF8F5] px-2 py-0.5 text-[11px] font-medium text-[#6E625E]">
                          {ingredient.id}
                        </span>
                      </div>
                      <div className="shrink-0 text-right">
                        <p className="text-[11px] text-[#8C827C]">Stok sistem</p>
                        <p className="text-sm font-medium text-[#6E625E]">
                          {formatQuantity(ingredient.currentStock)} {ingredient.unit}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-end gap-3">
                      <div className="min-w-0 flex-1">
                        <label className="mb-1.5 block text-xs font-medium text-[#6E625E]" htmlFor={`physical-mobile-${ingredient.id}`}>
                          Stok Fisik Aktual
                        </label>
                        <div className="flex items-center overflow-hidden rounded-lg border border-[#E5DFD7] focus-within:border-[#4A7C59] focus-within:ring-2 focus-within:ring-[#4A7C59]/15">
                          <input
                            className="min-w-0 flex-1 border-0 bg-transparent px-3 py-2 text-sm text-[#291D1A] outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
                            id={`physical-mobile-${ingredient.id}`}
                            min="0"
                            onChange={(event) => setActualQuantity(ingredient.id, event.target.value)}
                            step="any"
                            type="number"
                            value={actualQuantities[ingredient.id] ?? ''}
                          />
                          <span className="select-none border-l border-[#E5DFD7] bg-[#FAF8F5] px-3 py-2 text-xs text-[#6E625E]">
                            {ingredient.unit}
                          </span>
                        </div>
                      </div>
                      <button
                        className="shrink-0 rounded-lg border border-[#4A7C59]/20 px-2.5 py-2 text-xs font-semibold text-[#365C41] transition-colors hover:bg-[#EAEFE8]"
                        onClick={() => setActualQuantity(ingredient.id, String(ingredient.currentStock))}
                        type="button"
                      >
                        Sesuai
                      </button>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-[#6E625E]">Selisih</span>
                      {renderVariance(ingredient)}
                    </div>
                  </li>
                ))}
              </ul>
            </>
          )}

          <div className="border-t border-[#E5DFD7] bg-white p-4 sm:p-5">
            <label className="mb-2 block text-sm font-medium text-[#291D1A]" htmlFor="closing-notes">
              Catatan Closing <span className="font-normal text-[#8C827C]">(Opsional)</span>
            </label>
            <textarea
              className="min-h-20 w-full resize-y rounded-xl border border-[#E5DFD7] px-3 py-2.5 text-sm text-[#291D1A] outline-none placeholder:text-[#8C827C] focus:border-[#4A7C59] focus:ring-4 focus:ring-[#4A7C59]/15"
              id="closing-notes"
              onChange={(event) => setNotes(event.target.value)}
              placeholder="Misal: Selisih susu UHT karena tumpah saat shift sore"
              value={notes}
            />

            {notice && (
              <div
                className={`mt-4 flex items-start gap-2 rounded-xl border px-3 py-2.5 text-sm ${
                  notice.type === 'success'
                    ? 'border-[#4A7C59]/20 bg-[#EAEFE8] text-[#365C41]'
                    : 'border-red-200 bg-red-50 text-red-800'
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
              <p className="text-sm text-[#6E625E]">
                {filledCount} dari {ingredients.length} bahan sudah diisi
              </p>
              <button
                className="min-h-11 rounded-xl bg-[#4A1C12] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#36130C] disabled:cursor-not-allowed disabled:opacity-50"
                disabled={loadingIngredients || submitting || filledCount === 0}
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
