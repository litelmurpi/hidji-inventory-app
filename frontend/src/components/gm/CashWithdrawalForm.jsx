import { useRef, useState } from 'react'
import { ArrowDownToLine, ReceiptText } from 'lucide-react'
import { useAuth } from '../../context/useAuth.js'
import { apiRequest } from '../../services/api.js'
import { Notice } from './GmPrimitives.jsx'
import { currency, fieldClass } from './gmUtils.js'

function CashWithdrawalForm({
  balance,
  onSuccess,
  dark = false,
  showPresets = false,
  buttonLabel = 'Tarik Tunai',
  amountLabel = 'Nominal Penarikan',
}) {
  const { user } = useAuth()
  const storageKey = 'hidji-cash-withdrawal:' + (user?.id || user?.username)
  const [pending, setPending] = useState(() => {
    try {
      return JSON.parse(sessionStorage.getItem(storageKey))
    } catch {
      return null
    }
  })
  const [amount, setAmount] = useState('')
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState(null)
  const submitting = useRef(false)

  async function submit(event) {
    event.preventDefault()
    if (submitting.current) return
    setNotice(null)
    const numericAmount = pending?.amount ?? Number(amount)
    if (!Number.isInteger(numericAmount) || numericAmount < 1 || numericAmount > 2_147_483_647) {
      setNotice({ type: 'error', message: 'Masukkan nominal rupiah bulat antara Rp 1 dan Rp 2.147.483.647.' })
      return
    }
    if (!pending && numericAmount > balance) {
      setNotice({
        type: 'error',
        message: 'Saldo kas tidak mencukupi. Tersedia ' + currency(balance) + '.',
      })
      return
    }

    submitting.current = true
    setBusy(true)
    try {
      const request = pending ?? { amount: numericAmount, client_request_id: crypto.randomUUID() }
      if (!pending) {
        sessionStorage.setItem(storageKey, JSON.stringify(request))
        setPending(request)
      }
      await apiRequest('/cash/withdrawals', { method: 'POST', body: request, timeout: 15000 })
      sessionStorage.removeItem(storageKey)
      setPending(null)
      setAmount('')
      setNotice({ type: 'success', message: 'Penarikan ' + currency(numericAmount) + ' dicatat.' })
      onSuccess?.()
    } catch (error) {
      if (error?.status === 422 || error?.status === 409) {
        sessionStorage.removeItem(storageKey)
        setPending(null)
        setAmount(String(numericAmount))
        const available = error.data?.error?.details?.[0]?.available
        setNotice({
          type: 'error',
          message: error.code === 'CASH_BALANCE_INSUFFICIENT' && Number.isFinite(available)
            ? 'Saldo kas tidak mencukupi. Tersedia ' + currency(available) + '.'
            : error.message,
        })
      } else {
        setNotice({ type: 'error', message: 'Penarikan belum terkonfirmasi. Coba lagi.' })
      }
    } finally {
      submitting.current = false
      setBusy(false)
    }
  }

  const darkInput = dark ? 'border-white/20 bg-white/10 text-white placeholder:text-white/50' : ''
  return (
    <form className={dark ? 'space-y-2' : 'space-y-2.5'} onSubmit={submit}>
      <div className="flex items-end justify-between gap-2">
        <label className={`text-sm font-medium ${dark ? 'text-white/75' : 'text-muted-foreground'}`} htmlFor={dark ? 'quick-withdraw-amount' : 'withdraw-amount'}>{amountLabel}</label>
        <span className={`text-xs ${dark ? 'text-white/65' : 'text-muted-foreground'}`}>Saldo {balance == null ? '—' : currency(balance)}</span>
      </div>
      <input
        className={`${fieldClass} min-h-11 rounded-md px-2.5 text-xs ${darkInput}`}
        id={dark ? 'quick-withdraw-amount' : 'withdraw-amount'}
        disabled={busy || Boolean(pending)}
        max={2_147_483_647}
        min="1"
        onChange={(event) => setAmount(event.target.value)}
        placeholder="Rp 0"
        type="number"
        value={pending?.amount ?? amount}
      />
      {showPresets && !pending && (
        <div className="flex flex-wrap gap-1">
          {[50000, 100000, 200000].map((preset) => (
            <button className={`rounded-full border px-2 py-1 text-xs ${dark ? 'border-white/20 text-white/80 hover:bg-white/10' : 'border-border text-muted-foreground hover:bg-muted'}`} disabled={busy} key={preset} onClick={() => setAmount(String(preset))} type="button">{preset / 1000} rb</button>
          ))}
          <button className={`rounded-full border px-2 py-1 text-xs ${dark ? 'border-white/20 text-white/80 hover:bg-white/10' : 'border-border text-muted-foreground hover:bg-muted'}`} disabled={busy || balance == null} onClick={() => setAmount(String(balance))} type="button">Semua saldo</button>
        </div>
      )}
      {notice && <Notice notice={notice} onDismiss={() => setNotice(null)} />}
      <button className={`flex min-h-10 w-full items-center justify-center gap-1.5 rounded-md px-3 text-sm font-semibold transition hover:opacity-90 disabled:opacity-50 ${
        dark ? 'bg-white text-[#2B1E16]' : 'bg-primary text-primary-foreground'
      }`} disabled={busy || (!pending && balance == null)} type="submit">
        {showPresets ? <ReceiptText aria-hidden="true" className="size-3" /> : <ArrowDownToLine aria-hidden="true" className="size-3" />}
        {busy ? 'Memproses...' : pending ? 'Coba Lagi' : buttonLabel}
      </button>
    </form>
  )
}

export default CashWithdrawalForm
