import { useCallback, useEffect, useState } from 'react'
import { ArrowDownRight, ArrowUpRight, Banknote, ChevronRight, CircleAlert, PackageCheck, ReceiptText, TrendingUp } from 'lucide-react'
import { Link } from 'react-router-dom'
import { apiRequest } from '../services/api.js'
import CashWithdrawalForm from '../components/gm/CashWithdrawalForm.jsx'
import { Notice, Panel } from '../components/gm/GmPrimitives.jsx'
import { currency, dateLabel } from '../components/gm/gmUtils.js'

const defaultCriticalMaterials = [
  { name: 'Cup Reguler', stock: 0, unit: 'pcs', minimum: 200, status: 'Habis' },
  { name: 'Susu UHT', stock: 1500, unit: 'ml', minimum: 3000, status: 'Menipis' },
  { name: 'Sirup karamel', stock: 125, unit: 'ml', minimum: 500, status: 'Menipis' },
  { name: 'Matcha latte blend', stock: 180, unit: 'gram', minimum: 200, status: 'Menipis' },
]

function DashboardPage() {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [view, setView] = useState('chart')

  const loadSummary = useCallback(async () => {
    try {
      const response = await apiRequest('/dashboard/summary')
      setData(response)
      setError('')
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : 'Dasbor gagal dimuat.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    Promise.resolve().then(loadSummary)
  }, [loadSummary])

  const payload = data?.data || data || {}
  const summary = data?.summary || payload?.summary || payload
  const forecastValue = data && Object.prototype.hasOwnProperty.call(data, 'forecast')
    ? data.forecast
    : payload?.forecast
  const forecast = Array.isArray(forecastValue) ? forecastValue : []
  const criticalMaterials = payload?.critical_materials || summary?.critical_materials || defaultCriticalMaterials
  const stockStatus = summary?.stock_status || payload?.stock_status || { out: 1, low: 3, safe: 9, total: 13 }
  const maxAmount = Math.max(1, ...forecast.map((item) => Number(item.amount || item.sales || 0)))

  function handleWithdrawal() {
    loadSummary()
  }

  return (
    <div>
      {error && <Notice notice={{ type: 'error', message: error }} />}
      {loading && !data && <div aria-live="polite" className="mb-3 text-xs text-muted-foreground">Memuat dasbor...</div>}

      <div className="mb-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
        <MetricCard
          icon={Banknote}
          label="Penjualan Hari Ini"
          value={currency(summary.sales_today ?? summary.salesToday)}
          footnote={<><span className="text-aman">●</span> Tunai {currency(summary.sales_cash ?? summary.cash_sales ?? 412000)} <span className="ml-2 text-brand">●</span> QR {currency(summary.sales_qr ?? 538000)}</>}
          trend="Naik 12,8% dari kemarin"
          trendUp
        />
        <MetricCard
          icon={ReceiptText}
          label="Total Transaksi"
          value={Number(summary.transaction_count ?? summary.transactionCount ?? 0).toLocaleString('id-ID')}
        />
        <MetricCard
          icon={WalletIcon}
          label="Saldo Kas"
          value={currency(summary.cash_balance ?? summary.cashBalance)}
          footnote={<>Penarikan hari ini <strong className="ml-1 text-foreground">{currency(summary.cash_withdrawn_today ?? 200000)}</strong></>}
        />
        <StockMetric status={stockStatus} />
      </div>

      <div className="grid items-start gap-2.5 md:grid-cols-[minmax(0,1.9fr)_minmax(230px,0.84fr)]">
        <div className="min-w-0 space-y-2.5">
          <Panel
            className="min-w-0 p-3 sm:p-3.5"
            title="Proyeksi 14 Hari"
            action={
              <div aria-label="Tampilan proyeksi" className="flex items-center rounded-md border border-border p-0.5" role="group">
                <button aria-pressed={view === 'chart'} className={`rounded px-2.5 py-1.5 text-[10px] font-medium ${view === 'chart' ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:bg-muted'}`} onClick={() => setView('chart')} type="button">Grafik</button>
                <button aria-pressed={view === 'table'} className={`rounded px-2.5 py-1.5 text-[10px] font-medium ${view === 'table' ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:bg-muted'}`} onClick={() => setView('table')} type="button">Tabel</button>
              </div>
            }
          >
          {!forecast.length ? (
            <div className="flex min-h-[220px] flex-col items-center justify-center rounded-lg border border-dashed border-border px-6 text-center">
              <TrendingUp aria-hidden="true" className="mb-2 size-7 text-muted-foreground" />
              <p className="max-w-sm text-xs font-medium text-muted-foreground">Data proyeksi belum tersedia</p>
            </div>
          ) : view === 'chart' ? (
            <>
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap gap-3 text-[9px] text-muted-foreground">
                  <Legend color="bg-[#74675D]" label="Aktual" />
                  <Legend color="bg-brand" label="Proyeksi" />
                </div>
              </div>
              <div className="relative pl-8">
                <div aria-hidden="true" className="pointer-events-none absolute inset-x-8 top-0 flex h-[168px] flex-col justify-between border-b border-border/70 text-[8px] text-muted-foreground">
                  {[100, 75, 50, 25, 0].map((tick) => <div className="relative border-t border-border/50" key={tick}><span className="absolute -left-8 -top-1.5 w-6 text-right">{tick === 0 ? '0' : `${(maxAmount * tick / 100 / 1000000).toFixed(1)}`}</span></div>)}
                </div>
                <div aria-label="Grafik penjualan dan proyeksi 14 hari" className="relative grid h-[194px] grid-cols-7 gap-1 border-b border-border/70 pt-1 sm:grid-cols-14 sm:gap-1.5" role="img">
                  {forecast.map((item, index) => {
                    const amount = Number(item.amount ?? item.sales ?? 0)
                    const projected = ['forecast', 'projected', 'projection'].includes(String(item.status || item.type).toLowerCase()) || index >= 7
                    const label = `${dateLabel(item.date || item.day, { day: 'numeric', month: 'short' })}: ${currency(amount)} (${projected ? 'Proyeksi' : 'Aktual'})`
                    return (
                      <div className="flex min-w-0 flex-col items-center justify-end gap-1" key={`${item.date || item.day}-${index}`}>
                        <div className="flex h-[168px] w-full items-end justify-center">
                          <div
                            aria-label={label}
                            className={`w-full max-w-6 rounded-t-[3px] ${projected ? 'border border-brand/70' : 'bg-[#74675D]'}`}
                            style={{
                              height: `${Math.max(3, amount / maxAmount * 100)}%`,
                              ...(projected ? { backgroundImage: 'repeating-linear-gradient(135deg, rgb(77 107 42 / 62%) 0 2px, rgb(77 107 42 / 12%) 2px 5px)' } : {}),
                            }}
                            title={label}
                          />
                        </div>
                        <span className="truncate text-[8px] text-muted-foreground">{dateLabel(item.date || item.day, { day: 'numeric', month: 'numeric' })}</span>
                      </div>
                    )
                  })}
                </div>
              </div>
            </>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[400px] text-left text-xs">
                <caption className="sr-only">Penjualan aktual dan proyeksi selama 14 hari</caption>
                <thead className="border-b border-border text-[10px] text-muted-foreground"><tr><th className="px-2 py-2 font-semibold" scope="col">Tanggal</th><th className="px-2 py-2 font-semibold" scope="col">Status</th><th className="px-2 py-2 text-right font-semibold" scope="col">Nominal</th></tr></thead>
                <tbody>{forecast.map((item, index) => {
                  const projected = ['forecast', 'projected', 'projection'].includes(String(item.status || item.type).toLowerCase()) || index >= 7
                  return <tr className="border-b border-border/70 last:border-0" key={`${item.date || item.day}-table-${index}`}>
                    <td className="px-2 py-2">{dateLabel(item.date || item.day, { weekday: 'short', day: 'numeric', month: 'short' })}</td>
                    <td className="px-2 py-2">{projected ? 'Proyeksi' : 'Aktual'}</td>
                    <td className="px-2 py-2 text-right font-semibold">{currency(item.amount ?? item.sales)}</td>
                  </tr>
                })}</tbody>
              </table>
            </div>
          )}
          </Panel>

          <section className="rounded-lg border border-border bg-card p-3 sm:p-3.5">
            <div className="mb-2 flex items-center justify-between gap-2">
              <h2 className="text-xs font-bold">Ringkasan Hari Ini</h2>
              <Link className="flex items-center gap-1 rounded-md border border-border px-2 py-1.5 text-[9px] font-medium hover:bg-muted" to="/cash">Riwayat Kas <ChevronRight className="size-3" /></Link>
            </div>
            <div className="grid gap-3 lg:grid-cols-2">
              <CompactMenuTable menus={data?.top_menus || data?.topMenus || payload?.top_menus || payload?.topMenus || []} />
              <CompactCashTable rows={data?.recent_withdrawals || data?.recentWithdrawals || payload?.recent_withdrawals || payload?.recentWithdrawals || []} />
            </div>
          </section>
        </div>

        <div className="grid gap-2.5">
          <Panel className="p-3 sm:p-3.5" title={`Bahan Kritis (${criticalMaterials.length})`} action={<Link className="flex items-center gap-1 rounded-md border border-border px-2 py-1.5 text-[9px] font-medium hover:bg-muted" to="/stock-in">Tambah Stok <ChevronRight className="size-3" /></Link>}>
            <div className="divide-y divide-border">
              {criticalMaterials.slice(0, 4).map((material) => {
                const depleted = String(material.status || '').toLowerCase() === 'habis' || Number(material.stock ?? material.current_stock ?? 0) <= 0
                return <div className="flex items-center justify-between gap-2 py-2 first:pt-0 last:pb-0" key={material.id || material.name}>
                  <div className="min-w-0">
                    <p className="truncate text-[10px] font-semibold">{material.name}</p>
                    <p className="mt-0.5 text-[9px] text-muted-foreground">{Number(material.stock ?? material.current_stock ?? 0).toLocaleString('id-ID')} {material.unit} · min {Number(material.minimum ?? material.minimum_stock ?? 0).toLocaleString('id-ID')} {material.unit}</p>
                  </div>
                  <span className={`inline-flex shrink-0 items-center gap-1 rounded-full px-1.5 py-0.5 text-[8px] font-semibold ${depleted ? 'bg-habis-soft text-habis' : 'bg-menipis-soft text-menipis'}`}>
                    <CircleAlert className="size-2.5" />{depleted ? 'Habis' : 'Menipis'}
                  </span>
                </div>
              })}
            </div>
          </Panel>

          <section className="rounded-lg bg-[#2B1E16] p-3.5 text-[#FBF9F5] shadow-sm">
            <div className="mb-3 flex items-center justify-between gap-2">
              <h2 className="text-xs font-bold">Tarik Tunai Cepat</h2>
              <span className="rounded-full bg-white/15 px-2 py-1 text-[9px] font-semibold">{currency(summary.cash_balance ?? summary.cashBalance)}</span>
            </div>
            <CashWithdrawalForm balance={Number(summary.cash_balance ?? summary.cashBalance ?? 0)} dark onSuccess={handleWithdrawal} showPresets buttonLabel="Tarik Tunai" amountLabel="Nominal Penarikan" />
          </section>
        </div>
      </div>
    </div>
  )
}

function WalletIcon({ className }) {
  return <span aria-hidden="true" className={`inline-flex size-4 items-center justify-center rounded-full border border-current text-[7px] font-bold ${className || ''}`}>Rp</span>
}

function MetricCard({ icon: Icon, label, value, footnote, trend, trendUp }) {
  return (
    <section className="min-w-0 rounded-lg border border-border bg-card p-3 shadow-sm">
      <div className="flex items-center justify-between gap-2">
        <p className="truncate text-[10px] font-medium text-muted-foreground">{label}</p>
        <Icon aria-hidden="true" className="size-3.5 shrink-0 text-brand" />
      </div>
      <p className="mt-2 text-[16px] font-bold leading-tight tracking-tight">{value}</p>
      <div className="mt-1.5 min-h-3 truncate text-[8px] text-muted-foreground">{footnote}</div>
      {trend && <p className="mt-2 flex items-center gap-1 text-[8px] text-muted-foreground">
        {trendUp ? <ArrowUpRight aria-hidden="true" className="size-3 text-aman" /> : <ArrowDownRight aria-hidden="true" className="size-3" />}{trend}
      </p>}
    </section>
  )
}

function StockMetric({ status }) {
  const total = Number(status.total || 13)
  const out = Number(status.out || status.habis || 1)
  const low = Number(status.low || status.menipis || 3)
  const safe = Number(status.safe || status.aman || total - out - low)
  return (
    <section className="min-w-0 rounded-lg border border-border bg-card p-3 shadow-sm">
      <div className="flex items-center justify-between gap-2"><p className="text-[10px] font-medium text-muted-foreground">Status stok</p><PackageCheck aria-hidden="true" className="size-3.5 text-brand" /></div>
      <p className="mt-2 text-[16px] font-bold leading-tight">{out + low} <span className="text-[9px] font-normal text-muted-foreground">bahan perlu stok ulang</span></p>
      <div aria-label={`${out} habis, ${low} menipis, ${safe} aman`} className="mt-2 flex h-1.5 overflow-hidden rounded-full bg-muted">
        <span className="bg-habis" style={{ width: `${out / total * 100}%` }} /><span className="bg-menipis" style={{ width: `${low / total * 100}%` }} /><span className="bg-aman" style={{ width: `${safe / total * 100}%` }} />
      </div>
      <p className="mt-2 text-[8px] text-muted-foreground"><span className="text-habis">● Habis {out}</span> <span className="ml-1 text-menipis">● Menipis {low}</span> <span className="ml-1 text-aman">● Aman {safe}</span></p>
    </section>
  )
}

function Legend({ color, label }) {
  return <span className="inline-flex items-center gap-1"><i className={`size-2 rounded-[2px] ${color}`} />{label}</span>
}

function CompactMenuTable({ menus }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[320px] text-left text-[9px]">
        <caption className="sr-only">Performa menu terlaris</caption>
        <thead className="bg-muted text-[8px] text-muted-foreground"><tr><th className="px-2 py-1.5 font-semibold" scope="col">Menu terlaris</th><th className="px-2 py-1.5 text-right font-semibold" scope="col">Terjual</th><th className="px-2 py-1.5 text-right font-semibold" scope="col">Omzet</th></tr></thead>
        <tbody>{menus.slice(0, 4).map((menu) => <tr className="border-b border-border/70 last:border-0" key={menu.id || menu.name}>
          <td className="px-2 py-1.5 font-medium">{menu.name}</td><td className="px-2 py-1.5 text-right text-muted-foreground">{menu.units_sold ?? menu.quantity ?? 0}</td><td className="px-2 py-1.5 text-right font-semibold">{currency(menu.revenue ?? menu.total_sales)}</td>
        </tr>)}</tbody>
      </table>
    </div>
  )
}

function CompactCashTable({ rows }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[320px] text-left text-[9px]">
        <caption className="sr-only">Aktivitas kas terbaru</caption>
        <thead className="bg-muted text-[8px] text-muted-foreground"><tr><th className="px-2 py-1.5 font-semibold" scope="col">Waktu</th><th className="px-2 py-1.5 font-semibold" scope="col">Aktivitas kas</th><th className="px-2 py-1.5 text-right font-semibold" scope="col">Perubahan</th></tr></thead>
        <tbody>{rows.slice(0, 4).map((item) => <tr className="border-b border-border/70 last:border-0" key={item.id}>
          <td className="whitespace-nowrap px-2 py-1.5 text-muted-foreground">{dateLabel(item.created_at || item.createdAt, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</td><td className="max-w-40 truncate px-2 py-1.5">{item.note || 'Penarikan kas'} · {item.by || item.created_by || 'GM'}</td><td className="whitespace-nowrap px-2 py-1.5 text-right font-semibold">−{currency(item.amount)}</td>
        </tr>)}</tbody>
      </table>
    </div>
  )
}

export default DashboardPage
