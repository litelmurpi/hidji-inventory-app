import { useEffect, useState } from 'react'
import { AlertCircle, CheckCircle2, PackagePlus, Plus, Trash2 } from 'lucide-react'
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

function StockInPage() {
  const { user } = useAuth()
  const [ingredients, setIngredients] = useState([])
  const [selectedIngredientId, setSelectedIngredientId] = useState('')
  const [quantity, setQuantity] = useState('')
  const [note, setNote] = useState('')
  const [drafts, setDrafts] = useState([])
  const [history, setHistory] = useState([])
  const [loadingIngredients, setLoadingIngredients] = useState(true)
  const [pageError, setPageError] = useState('')
  const [notice, setNotice] = useState(null)
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    let active = true

    function showFallback() {
      setIngredients(fallbackIngredients)
      setSelectedIngredientId((current) => current || fallbackIngredients[0].id)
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
          setSelectedIngredientId((current) => (
            ingredientList.some((ingredient) => ingredient.id === current)
              ? current
              : ingredientList[0]?.id || ''
          ))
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

  const selectedIngredient = ingredients.find((item) => item.id === selectedIngredientId)

  function addToDrafts(event) {
    event.preventDefault()
    const parsedQuantity = Number(quantity)

    if (!selectedIngredient) {
      setNotice({ type: 'error', message: 'Pilih bahan baku terlebih dahulu.' })
      return
    }

    if (!Number.isFinite(parsedQuantity) || parsedQuantity <= 0) {
      setNotice({ type: 'error', message: 'Jumlah masuk harus lebih dari 0.' })
      return
    }

    setDrafts((current) => [
      ...current,
      {
        key: globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random()}`,
        ingredientId: selectedIngredient.id,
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
    setDrafts((current) => current.filter((item) => item.key !== key))
  }

  function recordStockLocally(simulated) {
    const quantitiesByIngredient = new Map()
    drafts.forEach((item) => {
      quantitiesByIngredient.set(
        item.ingredientId,
        (quantitiesByIngredient.get(item.ingredientId) || 0) + item.quantity,
      )
    })

    setIngredients((current) => current.map((ingredient) => ({
      ...ingredient,
      currentStock: ingredient.currentStock + (quantitiesByIngredient.get(ingredient.id) || 0),
    })))
    setHistory((current) => [
      { key: globalThis.crypto?.randomUUID?.() || String(Date.now()), createdAt: new Date().toISOString(), items: drafts },
      ...current,
    ].slice(0, 5))
    setDrafts([])
    setNotice({
      type: 'success',
      message: simulated
        ? 'Stok masuk berhasil disimulasikan secara lokal.'
        : 'Stok masuk berhasil dicatat.',
    })
  }

  async function saveStockIn() {
    if (!drafts.length || submitting) return
    if (!globalThis.crypto?.randomUUID) {
      setNotice({ type: 'error', message: 'Browser ini tidak mendukung ID transaksi yang aman.' })
      return
    }

    setSubmitting(true)
    setNotice(null)
    const payload = {
      client_request_id: globalThis.crypto.randomUUID(),
      recorded_at: new Date().toISOString(),
      items: drafts.map(({ ingredientId, quantity: itemQuantity, unit, note: itemNote }) => ({
        ingredient_id: ingredientId,
        quantity: itemQuantity,
        unit,
        note: itemNote || undefined,
      })),
    }

    try {
      if (user?.auth_mode === 'demo') {
        recordStockLocally(true)
        return
      }

      try {
        await apiRequest('/stock/in', { method: 'POST', body: payload })
        recordStockLocally(false)
      } catch (error) {
        if (error instanceof ApiError && error.status === 404) {
          recordStockLocally(true)
          return
        }

        throw error
      }
    } catch (error) {
      setNotice({
        type: 'error',
        message: error instanceof Error ? error.message : 'Stok masuk gagal disimpan.',
      })
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="min-h-screen bg-[#FAF8F5] text-[#291D1A]">
      <StaffNavbar title="Stok Masuk" />
      <main className="mx-auto max-w-6xl px-4 pt-6 pb-10 sm:px-6">
        <header className="mb-6">
          <h1 className="text-2xl font-bold text-[#4A1C12]">Stok Masuk</h1>
          <p className="mt-1 text-sm text-[#6E625E]">
            Catat bahan baku yang baru datang ke kedai
          </p>
        </header>

        {pageError && (
          <div className="mb-5 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800" role="alert">
            <AlertCircle aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
            <span>{pageError}</span>
          </div>
        )}

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <section className="lg:col-span-2">
            <form
              className="rounded-2xl border border-[#E5DFD7] bg-white p-6 shadow-sm sm:p-8"
              onSubmit={addToDrafts}
            >
              <h2 className="mb-5 text-lg font-semibold text-[#4A1C12]">
                Form Input Barang Masuk
              </h2>

              <div>
                <label className="mb-2 block text-sm font-medium text-[#291D1A]" htmlFor="ingredient">
                  Bahan Baku
                </label>
                <select
                  className="w-full rounded-xl border border-[#DFD9D0] bg-white px-4 py-3 text-sm text-[#291D1A] outline-none transition focus:border-[#4A7C59] focus:ring-4 focus:ring-[#4A7C59]/15 disabled:opacity-60"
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
                  <span className="mt-2 inline-flex rounded-full bg-[#EAEFE8] px-3 py-1 text-xs font-medium text-[#365C41]">
                    Stok tercatat: {formatQuantity(selectedIngredient.currentStock)} {selectedIngredient.unit}
                  </span>
                )}
              </div>

              <div className="mt-5">
                <label className="mb-2 block text-sm font-medium text-[#291D1A]" htmlFor="quantity">
                  Jumlah Masuk
                </label>
                <div className="flex w-full items-center overflow-hidden rounded-xl border border-[#DFD9D0] bg-white focus-within:border-[#4A7C59] focus-within:ring-2 focus-within:ring-[#4A7C59]/20">
                  <input
                    className="min-w-0 flex-1 border-0 bg-transparent px-4 py-2.5 text-sm text-[#291D1A] focus:outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
                    id="quantity"
                    min="0.01"
                    onChange={(event) => setQuantity(event.target.value)}
                    placeholder="Masukkan jumlah"
                    required
                    step="any"
                    type="number"
                    value={quantity}
                  />
                  <span className="select-none border-l border-[#DFD9D0] bg-[#FAF8F5] px-4 py-2.5 text-sm font-medium text-[#6E625E]">
                    {selectedIngredient?.unit || '—'}
                  </span>
                </div>
              </div>

              <div className="mt-5">
                <label className="mb-2 block text-sm font-medium text-[#291D1A]" htmlFor="note">
                  Catatan / Sumber <span className="font-normal text-[#8C827C]">(Opsional)</span>
                </label>
                <input
                  className="w-full rounded-xl border border-[#DFD9D0] px-4 py-3 text-sm text-[#291D1A] outline-none transition focus:border-[#4A7C59] focus:ring-4 focus:ring-[#4A7C59]/15 placeholder:text-[#8C827C]"
                  id="note"
                  onChange={(event) => setNote(event.target.value)}
                  placeholder="Misal: Pengiriman dari supplier pusat"
                  value={note}
                />
              </div>

              {notice?.type === 'error' && (
                <div className="mt-4 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-800" role="alert">
                  <AlertCircle aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
                  <span>{notice.message}</span>
                </div>
              )}

              <button
                className="mt-6 inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-[#4A7C59]/30 bg-[#EAEFE8] px-5 py-2.5 text-sm font-semibold text-[#2E523A] transition-colors hover:bg-[#DCE3D9] disabled:cursor-not-allowed disabled:opacity-50"
                disabled={loadingIngredients || !selectedIngredient}
                type="submit"
              >
                <Plus aria-hidden="true" className="size-4" />
                Tambah ke Daftar
              </button>
            </form>
          </section>

          <aside className="space-y-5">
            <section className="rounded-2xl border border-[#E5DFD7] bg-white p-6 shadow-sm">
              <div className="mb-4 flex items-center justify-between gap-3">
                <h2 className="text-lg font-semibold text-[#4A1C12]">Daftar Kiriman</h2>
                <span className="rounded-full bg-[#FAF8F5] px-2.5 py-1 text-xs font-medium text-[#6E625E]">
                  {drafts.length} item
                </span>
              </div>

              {drafts.length ? (
                <ul className="space-y-3">
                  {drafts.map((item) => (
                    <li className="flex items-start justify-between gap-3 rounded-xl border border-[#E5DFD7] p-3" key={item.key}>
                      <div className="min-w-0">
                        <p className="font-medium text-[#291D1A]">{item.name}</p>
                        <p className="mt-1 text-sm font-semibold text-[#4A7C59]">
                          +{formatQuantity(item.quantity)} {item.unit}
                        </p>
                        {item.note && (
                          <p className="mt-1 break-words text-xs text-[#8C827C]">{item.note}</p>
                        )}
                      </div>
                      <button
                        aria-label={`Hapus ${item.name} dari daftar`}
                        className="flex size-8 shrink-0 items-center justify-center rounded-lg text-[#8C827C] transition-colors hover:bg-red-50 hover:text-red-700"
                        onClick={() => removeDraft(item.key)}
                        type="button"
                      >
                        <Trash2 aria-hidden="true" className="size-4" />
                      </button>
                    </li>
                  ))}
                </ul>
              ) : (
                <div className="flex min-h-32 flex-col items-center justify-center text-center text-sm text-[#8C827C]">
                  <PackagePlus aria-hidden="true" className="mb-2 size-6 opacity-60" />
                  Belum ada bahan dalam daftar
                </div>
              )}

              {notice?.type === 'success' && (
                <div className="mt-4 flex items-start gap-2 rounded-xl border border-[#4A7C59]/20 bg-[#EAEFE8] px-3 py-2.5 text-sm text-[#365C41]" role="status">
                  <CheckCircle2 aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
                  <span>{notice.message}</span>
                </div>
              )}

              <button
                className="mt-5 min-h-12 w-full rounded-xl bg-[#4A1C12] px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#36130C] disabled:cursor-not-allowed disabled:opacity-50"
                disabled={!drafts.length || submitting}
                onClick={saveStockIn}
                type="button"
              >
                {submitting ? 'Menyimpan...' : 'Simpan Stok Masuk'}
              </button>
            </section>

            <section className="rounded-2xl border border-[#E5DFD7] bg-white p-6 shadow-sm">
              <h2 className="mb-4 text-base font-semibold text-[#4A1C12]">Baru Dicatat Hari Ini</h2>
              {history.length ? (
                <ul className="space-y-3">
                  {history.map((entry) => (
                    <li className="border-b border-[#E5DFD7] pb-3 last:border-0 last:pb-0" key={entry.key}>
                      <p className="text-[11px] font-medium text-[#8C827C]">
                        {new Date(entry.createdAt).toLocaleTimeString('id-ID', {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </p>
                      <ul className="mt-1 space-y-1">
                        {entry.items.map((item) => (
                          <li className="text-xs leading-5 text-[#6E625E]" key={item.key}>
                            {item.name}: +{formatQuantity(item.quantity)} {item.unit}
                          </li>
                        ))}
                      </ul>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-xs leading-5 text-[#8C827C]">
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
