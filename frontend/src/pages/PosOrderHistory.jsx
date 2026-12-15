import { useInfiniteQuery } from '@tanstack/react-query'
import StaffNavbar from '../components/StaffNavbar.jsx'
import { useAuth } from '../context/useAuth.js'
import { apiRequest } from '../services/api.js'

const statusLabels = { succeeded: 'Berhasil', failed: 'Batal' }
const timestamp = new Intl.DateTimeFormat('id-ID', {
  dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Jakarta',
})

const currency = new Intl.NumberFormat('id-ID', {
  style: 'currency', currency: 'IDR', maximumFractionDigits: 0,
})

export default function PosOrderHistory() {
  const { user } = useAuth()
  const demo = user?.isDemo === true || user?.auth_mode === 'demo'
  const query = useInfiniteQuery({
    queryKey: ['pos-history', user?.username, demo],
    initialPageParam: null,
    queryFn: async ({ pageParam, signal }) => {
      const params = new URLSearchParams({ limit: '20' })
      if (pageParam) params.set('cursor', pageParam)
      const response = await apiRequest('/sales?' + params, { liveOnly: !demo, signal })
      if (!Array.isArray(response?.data)) throw new Error('Data riwayat pesanan tidak dapat dibaca.')
      return response
    },
    getNextPageParam: (page) => page.next_cursor ?? undefined,
  })
  const orders = query.data?.pages.flatMap((page) => page.data.filter((order) =>
    order.status === 'succeeded' || order.status === 'failed',
  )) ?? []

  return (
    <div className="min-h-screen bg-background text-foreground">
      <StaffNavbar title="Riwayat pesanan" />
      <main className="mx-auto max-w-xl px-4 py-5 sm:px-6">
        <section aria-label="Daftar pesanan" className="space-y-2 rounded-[12px] border border-border bg-card px-4 py-2 text-sm">
          {demo && <p className="text-xs text-muted-foreground">Data contoh</p>}
          {query.isLoading && <p role="status">Memuat riwayat pesanan…</p>}
          {query.isError && (
            <div className="flex items-center justify-between gap-2" role="alert">
              <span>{query.error?.message || 'Riwayat pesanan gagal dimuat.'}</span>
              <button type="button" className="min-h-10 font-semibold text-brand" onClick={() => query.refetch()}>Coba lagi</button>
            </div>
          )}
          {query.isSuccess && !orders.length && !query.hasNextPage && <p>Belum ada riwayat pesanan.</p>}
          {orders.length > 0 && (
            <ul className="divide-y divide-border">
              {orders.map((order) => (
                <li key={order.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                  <div>
                    <p className="font-semibold">{currency.format(order.total)} · {order.payment_method === 'cash' ? 'Tunai' : 'QRIS'}</p>
                    <p className="text-xs text-muted-foreground">{timestamp.format(new Date(order.created_at))}</p>
                  </div>
                  <span className={'rounded-full px-2 py-1 text-xs font-medium ' +
                      (order.status === 'succeeded' ? 'bg-aman-soft text-aman' : 'bg-muted text-muted-foreground')}>
                      {statusLabels[order.status]}
                    </span>
                </li>
              ))}
            </ul>
          )}
          {query.hasNextPage && (
            <button type="button" disabled={query.isFetchingNextPage} onClick={() => query.fetchNextPage()}
              className="min-h-10 font-semibold text-brand">
              {query.isFetchingNextPage ? 'Memuat…' : 'Muat lagi'}
            </button>
          )}
        </section>
      </main>
    </div>
  )
}
