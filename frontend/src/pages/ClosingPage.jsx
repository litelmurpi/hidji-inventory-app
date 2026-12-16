import { useOutletContext } from 'react-router-dom'
import { useEffect, useMemo, useRef, useState } from 'react'
import { AlertCircle, Check, CheckCircle2, Search } from 'lucide-react'
import { useQueryClient } from '@tanstack/react-query'
import OfflineBanner from '../components/OfflineBanner.jsx'
import { useAuth } from '../context/useAuth.js'
import { useOnlineStatus } from '../hooks/useOnlineStatus.js'
import { ApiError, apiRequest } from '../services/api.js'

const quantityFormatter = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 4 })

function formatQuantity(quantity) {
  return quantityFormatter.format(quantity)
}

function validCount(value, unit) {
  const pattern = unit === 'pcs' ? /^\d+$/ : /^\d+(?:\.\d{1,4})?$/
  return pattern.test(value) && Number(value) <= 1e9
}

function ClosingPage() {
  const refreshVersion = useOutletContext()
  const { user } = useAuth()
  const online = useOnlineStatus()
  const demo = user?.isDemo === true || user?.auth_mode === 'demo'
  const queryClient = useQueryClient()
  const requests = useRef(new Map())
  const loaded = useRef(-1)
  const saving = useRef(false)
  const [ingredients, setIngredients] = useState([])
  const [actualQuantities, setActualQuantities] = useState({})
  const [search, setSearch] = useState('')
  const [notes, setNotes] = useState('')
  const [loadCount, setLoadCount] = useState(0)
  const [loadingIngredients, setLoadingIngredients] = useState(true)
  const [pageError, setPageError] = useState('')
  const [notice, setNotice] = useState(null)
  const [submitting, setSubmitting] = useState(false)

  const hasDraft = Object.values(actualQuantities).some(Boolean)

  useEffect(() => {
    if (demo || !online || hasDraft || submitting || loaded.current === refreshVersion) return undefined
    const controller = new AbortController()
    apiRequest('/materials', { liveOnly: true, signal: controller.signal })
      .then((response) => {
        if (controller.signal.aborted) return
        if (!Array.isArray(response.data)) throw new Error('Data stok tidak dapat dibaca.')
        setIngredients(response.data.map(({ id, name, unit, current_stock }) => ({
          id, name, unit, currentStock: current_stock,
        })))
        loaded.current = refreshVersion
        setPageError('')
      })
      .catch((error) => {
        if (!controller.signal.aborted) setPageError(error.message || 'Stok gagal dimuat.')
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoadingIngredients(false)
      })
    return () => controller.abort()
  }, [demo, online, hasDraft, submitting, loadCount, refreshVersion])

  const filteredIngredients = useMemo(() => {
    const query = search.trim().toLocaleLowerCase('id-ID')
    if (!query) return ingredients

    return ingredients.filter((ingredient) => (
      ingredient.name.toLocaleLowerCase('id-ID').includes(query) ||
      ingredient.id.toLocaleLowerCase('id-ID').includes(query)
    ))
  }, [ingredients, search])

  const entered = ingredients.filter(({ id }) => (actualQuantities[id] ?? '') !== '')
  const changed = entered.filter(({ id, currentStock }) => Number(actualQuantities[id]) !== currentStock)
  const editable = online && !demo && !loadingIngredients && !pageError && !submitting

  function getVariance(ingredient) {
    const actualValue = actualQuantities[ingredient.id]
    if (actualValue === undefined || actualValue === '') return null

    const actual = Number(actualValue)
    if (!Number.isFinite(actual)) return null
    return Math.round((actual - ingredient.currentStock) * 10_000) / 10_000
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

  async function saveAdjustments() {
    if (saving.current || !editable || !changed.length || !notes.trim()) return
    const invalid = entered.find(({ id, unit }) => !validCount(actualQuantities[id], unit))
    if (invalid) {
      setNotice({
        type: 'error',
        message: invalid.unit === 'pcs'
          ? invalid.name + ' harus diisi dengan bilangan bulat dari 0 sampai 1 miliar.'
          : invalid.name + ' harus diisi dari 0 sampai 1 miliar dengan maksimal 4 angka desimal.',
      })
      return
    }

    saving.current = true
    setSubmitting(true)
    setNotice(null)
    let saved = 0
    try {
      for (const { id, name, currentStock } of changed) {
        const fields = { material_id: id, expected_stock: currentStock, counted_stock: Number(actualQuantities[id]), reason: notes.trim() }
        const fingerprint = JSON.stringify(fields)
        const previous = requests.current.get(id)
        const requestId = previous?.fingerprint === fingerprint ? previous.requestId : crypto.randomUUID()
        requests.current.set(id, { fingerprint, requestId })

        try {
          const { data } = await apiRequest('/stock/adjustments', {
            liveOnly: true,
            method: 'POST',
            body: { ...fields, client_request_id: requestId },
          })
          if (data?.material_id !== id || !Number.isFinite(data.stock_after)) {
            throw new Error('Konfirmasi dari server belum bisa dibaca. Coba simpan kembali.')
          }
          requests.current.delete(id)
          setIngredients((rows) => rows.map((row) => row.id === id ? { ...row, currentStock: data.stock_after } : row))
          setActualQuantities((values) => ({ ...values, [id]: '' }))
          saved++
        } catch (error) {
          const stock = error instanceof ApiError && error.code === 'STOCK_CHANGED'
            ? error.data?.error?.details?.[0]?.current_stock : undefined
          if (Number.isFinite(stock)) {
            requests.current.delete(id)
            setIngredients((rows) => rows.map((row) => row.id === id ? { ...row, currentStock: stock } : row))
            setActualQuantities((values) => ({ ...values, [id]: '' }))
          }
          const message = Number.isFinite(stock)
            ? name + ': stok sistem berubah. Periksa stok terbaru dan hitung ulang.'
            : name + ': ' + (error.message || 'Koreksi gagal disimpan.')
          setNotice({ type: 'error', message: (saved ? saved + ' koreksi tersimpan. ' : '') + message })
          return
        }
      }
      setActualQuantities({})
      setNotes('')
      setNotice({ type: 'success', message: saved + ' koreksi stok tersimpan.' })
    } finally {
      if (saved) {
        for (const key of ['stock-movements', 'materials', 'dashboard-summary', 'restock-recommendations']) {
          void queryClient.invalidateQueries({ queryKey: [key] })
        }
      }
      saving.current = false
      setSubmitting(false)
    }
  }

  return (
    <div className="text-foreground">
      {!online && <OfflineBanner />}
      <div className="mx-auto max-w-6xl">
        {demo && <p className="mb-5 text-sm text-muted-foreground">Masuk sebagai GM untuk mengoreksi stok.</p>}

        {pageError && (
          <div className="mb-5 flex items-start gap-2 rounded-[10px] border border-destructive/30 bg-habis-soft px-4 py-3 text-sm text-habis" role="alert">
            <AlertCircle aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
            <span className="flex-1">{pageError}</span>
            <button type="button" className="min-h-10 px-2 font-semibold" disabled={!online}
              onClick={() => { setLoadingIngredients(true); setLoadCount((count) => count + 1) }}>
              Coba lagi
            </button>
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

          {loadingIngredients && online && !demo ? (
            <p className="px-5 py-10 text-center text-sm text-muted-foreground">Memuat daftar bahan baku...</p>
          ) : !filteredIngredients.length ? (
            <p className="px-5 py-10 text-center text-sm text-muted-foreground">
              {ingredients.length ? 'Bahan baku tidak ditemukan.' : 'Belum ada stok untuk ditampilkan.'}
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
                                disabled={!editable}
                                max="1000000000"
                                step={ingredient.unit === 'pcs' ? '1' : '0.0001'}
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
                              disabled={!editable}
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
                            aria-label={`Stok fisik ${ingredient.name}`}
                            min="0"
                            onChange={(event) => setActualQuantity(ingredient.id, event.target.value)}
                            disabled={!editable}
                            max="1000000000"
                            step={ingredient.unit === 'pcs' ? '1' : '0.0001'}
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
                        disabled={!editable}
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
              Alasan koreksi
            </label>
            <textarea
              className="min-h-20 w-full resize-y rounded-[10px] border border-input bg-card px-3 py-2.5 text-sm text-foreground outline-none placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-background"
              id="closing-notes"
              maxLength={100}
              required
              disabled={!editable}
              onChange={(event) => setNotes(event.target.value)}
              placeholder="Misal: Tumpah saat shift sore"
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
                {changed.length} bahan dengan selisih
              </p>
              <button
                className="min-h-12 rounded-[10px] bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground transition-colors hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:cursor-not-allowed disabled:opacity-45"
                disabled={!editable || changed.length === 0 || !notes.trim()}
                onClick={saveAdjustments}
                type="button"
              >
                {submitting ? 'Menyimpan...' : 'Simpan koreksi stok'}
              </button>
            </div>
          </div>
        </section>
      </div>
    </div>
  )
}

export default ClosingPage
