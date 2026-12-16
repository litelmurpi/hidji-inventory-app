import { useOutletContext } from 'react-router-dom'
import { useQueryClient } from '@tanstack/react-query'
import { useCallback, useEffect, useState } from 'react'
import { Banknote, ChevronDown, WalletCards } from 'lucide-react'
import { apiRequest } from '../services/api.js'
import CashWithdrawalForm from '../components/gm/CashWithdrawalForm.jsx'
import { Notice, Panel } from '../components/gm/GmPrimitives.jsx'
import { currency, dateLabel } from '../components/gm/gmUtils.js'

function CashPage() {
  const refreshVersion = useOutletContext()
  const queryClient = useQueryClient()
  const [rows, setRows] = useState([])
  const [cursor, setCursor] = useState(null)
  const [balance, setBalance] = useState(null)
  const [cashIn, setCashIn] = useState(null)
  const [withdrawnToday, setWithdrawnToday] = useState(null)
  const [loading, setLoading] = useState(true)
  const [loadingMore, setLoadingMore] = useState(false)
  const [error, setError] = useState('')

  const loadWithdrawals = useCallback(async (nextCursor = null, append = false) => {
    if (append) setLoadingMore(true)
    else setLoading(true)
    try {
      const [response, summary] = await Promise.all([
        apiRequest('/cash/withdrawals' + (nextCursor ? '?cursor=' + encodeURIComponent(nextCursor) : '')),
        append ? null : apiRequest('/dashboard/summary'),
      ])
      const records = response?.data ?? response?.withdrawals
      if (!Array.isArray(records)) throw new Error('Data riwayat penarikan tidak valid.')
      setRows((current) => append ? [...current, ...records] : records)
      setCursor(response.next_cursor ?? null)
      if (summary) {
        setBalance(summary.data?.cash?.available ?? summary.summary?.cash_balance ?? null)
        setCashIn(summary.data?.sales?.cash ?? summary.summary?.cash_in_today ?? null)
        setWithdrawnToday(summary.data?.cash?.withdrawn_today ?? summary.summary?.cash_withdrawn_today ?? null)
      }
      setError('')
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : 'Riwayat penarikan gagal dimuat.')
    } finally {
      setLoading(false)
      setLoadingMore(false)
    }
  }, [])

  useEffect(() => {
    Promise.resolve().then(() => loadWithdrawals())
  }, [loadWithdrawals, refreshVersion])

  return (
    <div>
      {error && <Notice notice={{ type: 'error', message: error }} />}
      <div className="mb-2.5 grid gap-2 sm:grid-cols-3">
        <SummaryCard icon={WalletCards} label="Saldo Kas" value={balance == null ? "—" : currency(balance)} />
        <SummaryCard icon={Banknote} label="Penarikan Hari Ini" value={withdrawnToday == null ? '—' : currency(withdrawnToday)} />
        <SummaryCard icon={Banknote} label="Penjualan Tunai Hari Ini" value={cashIn == null ? '—' : currency(cashIn)} />
      </div>

      <div className="grid min-w-0 items-start gap-2.5 md:grid-cols-2">
        <Panel className="min-w-0 min-h-[400px]" title="Penarikan Kas">
          <CashWithdrawalForm
            amountLabel="Nominal Penarikan"
            balance={balance}
            buttonLabel="Catat Penarikan"
            onSuccess={() => {
              void loadWithdrawals()
              void queryClient.invalidateQueries({ queryKey: ['pos-dashboard-summary'] })
            }}
            showPresets
          />
        </Panel>

        <Panel className="min-w-0" title="Riwayat Penarikan">
          {loading && <p aria-live="polite" className="py-5 text-xs text-muted-foreground">Memuat riwayat...</p>}
          {!loading && (
            <>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[400px] text-left text-sm">
                  <caption className="sr-only">Riwayat penarikan: waktu, catatan, pengguna, dan nominal</caption>
                  <thead className="sr-only"><tr><th scope="col">Waktu</th><th scope="col">Keterangan</th><th scope="col">Oleh</th><th scope="col">Nominal</th></tr></thead>
                  <tbody>
                    {rows.map((item) => (
                      <tr className="border-b border-border/70 last:border-0" key={item.id}>
                        <td className="w-[116px] py-1.5 pr-2 align-middle">
                          <span className="flex items-center gap-2">
                            <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-muted text-muted-foreground"><Banknote aria-hidden="true" className="size-3" /></span>
                            <span className="whitespace-nowrap text-xs">{dateLabel(item.created_at || item.createdAt, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</span>
                          </span>
                        </td>
                        <td className="min-w-[140px] py-1.5 pr-2">
                          <p className="truncate text-xs font-medium">{item.note || item.description || 'Penarikan kas'}</p>
                        </td>
                        <td className="w-[82px] py-1.5 pr-2 text-xs text-muted-foreground">{item.by || item.created_by || item.user?.full_name || 'GM'}</td>
                        <td className="w-[88px] whitespace-nowrap py-1.5 text-right text-xs font-semibold">−{currency(item.amount)}</td>
                      </tr>
                    ))}
                    {!rows.length && <tr><td className="py-8 text-center text-muted-foreground" colSpan="4">Belum ada penarikan.</td></tr>}
                  </tbody>
                </table>
              </div>
              {cursor && <button className="mt-2 flex min-h-10 w-full items-center justify-center gap-1 rounded-md border border-border text-xs font-medium hover:bg-muted disabled:opacity-50" disabled={loadingMore} onClick={() => loadWithdrawals(cursor, true)} type="button">{loadingMore ? 'Memuat...' : 'Muat Lebih Banyak'} <ChevronDown className="size-3" /></button>}
            </>
          )}
        </Panel>
      </div>
    </div>
  )
}

function SummaryCard({ icon: Icon, label, value }) {
  return (
    <section className="rounded-lg border border-border bg-card px-3 py-2.5 shadow-sm">
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs text-muted-foreground">{label}</p>
        <Icon aria-hidden="true" className="size-3 text-brand" />
      </div>
      <p className="mt-1 text-[15px] font-bold leading-tight">{value}</p>
    </section>
  )
}

export default CashPage
