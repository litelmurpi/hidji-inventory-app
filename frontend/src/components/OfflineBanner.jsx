import { WifiOff } from 'lucide-react'

function OfflineBanner() {
  return (
    <div
      className="border-b border-menipis/30 bg-menipis-soft px-4 py-2.5 text-center text-sm font-medium text-menipis"
      role="status"
    >
      <span className="inline-flex items-center gap-2">
        <WifiOff aria-hidden="true" className="size-4 shrink-0" />
        Tidak tersambung — menampilkan data terakhir, transaksi sementara dinonaktifkan
      </span>
    </div>
  )
}

export default OfflineBanner
