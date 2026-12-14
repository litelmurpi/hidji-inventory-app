import { useState } from 'react'
import { ArrowDownToLine, ReceiptText } from 'lucide-react'
import { useAuth } from '../../context/useAuth.js'
import { apiRequest } from '../../services/api.js'
import { Notice } from './GmPrimitives.jsx'
import { currency, fieldClass } from './gmUtils.js'

function CashWithdrawalForm({
  balance,
  onSuccess,
  dark = false,
  showNote = true,
  showPresets = false,
  buttonLabel = 'Tarik Tunai',
  amountLabel = 'Nominal Penarikan',
}) {
  const { user } = useAuth()
  const [amount, setAmount] = useState('')
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState(null)

  async function submit(event) {
    event.preventDefault()
    setNotice(null)
    const numericAmount = Number(amount)
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      setNotice({ type: 'error', message: 'Masukkan nominal di atas Rp 0.' })
      return
    }
    if (numericAmount > balance) {
      setNotice({
        type: 'error',
        message: `Saldo kas tidak mencukupi. Tersedia ${currency(balance)} · Kurang ${currency(numericAmount - balance)}.`,
      })
      return
    }
    if (showNote && !note.trim()) {
      setNotice({ type: 'error', message: 'Catatan wajib diisi.' })
      return
    }

    setBusy(true)
    try {
      const response = await apiRequest('/cash/withdrawals', {
        method: 'POST',
        body: {
          amount: numericAmount,
          note: note.trim() || 'Penarikan kas operasional',
          by: user?.name || user?.username,
        },
      })
      const payload = response?.data || response
      setAmount('')
      setNote('')
      setNotice({ type: 'success', message: `Penarikan ${currency(numericAmount)} dicatat.` })
      onSuccess?.(payload)
    } catch (error) {
      if (error?.status === 409 && error?.code === 'CASH_BALANCE_INSUFFICIENT') {
        const serverBalance = error.available
          ?? error.data?.available_balance
          ?? error.data?.error?.available_balance
          ?? error.data?.error?.details?.available_balance
          ?? balance
        setNotice({
          type: 'error',
          message: `Saldo kas tidak mencukupi. Tersedia ${currency(Number(serverBalance))} · Kurang ${currency(Math.max(0, numericAmount - Number(serverBalance)))}.`,
        })
      } else {
        setNotice({ type: 'error', message: error instanceof Error ? error.message : 'Penarikan kas gagal.' })
      }
    } finally {
      setBusy(false)
    }
  }

  const darkInput = dark ? 'border-white/20 bg-white/10 text-white placeholder:text-white/50' : ''
  return (
    <form className={dark ? 'space-y-2' : 'space-y-2.5'} onSubmit={submit}>
      <div className="flex items-end justify-between gap-2">
        <label className={`text-[10px] font-medium ${dark ? 'text-white/75' : 'text-muted-foreground'}`} htmlFor={dark ? 'quick-withdraw-amount' : 'withdraw-amount'}>{amountLabel}</label>
        <span className={`text-[9px] ${dark ? 'text-white/65' : 'text-muted-foreground'}`}>Saldo {currency(balance)}</span>
      </div>
      <input
        className={`${fieldClass} min-h-9 rounded-md px-2.5 text-xs ${darkInput}`}
        id={dark ? 'quick-withdraw-amount' : 'withdraw-amount'}
        min="1"
        onChange={(event) => setAmount(event.target.value)}
        placeholder="Rp 0"
        type="number"
        value={amount}
      />
      {showPresets && (
        <div className="flex flex-wrap gap-1">
          {[50000, 100000, 200000].map((preset) => (
            <button className={`rounded-full border px-2 py-1 text-[8px] ${dark ? 'border-white/20 text-white/80 hover:bg-white/10' : 'border-border text-muted-foreground hover:bg-muted'}`} key={preset} onClick={() => setAmount(String(preset))} type="button">{preset / 1000} rb</button>
          ))}
          <button className={`rounded-full border px-2 py-1 text-[8px] ${dark ? 'border-white/20 text-white/80 hover:bg-white/10' : 'border-border text-muted-foreground hover:bg-muted'}`} onClick={() => setAmount(String(balance))} type="button">Semua saldo</button>
        </div>
      )}
      {showNote && (
        <>
          <label className={`block text-[10px] font-medium ${dark ? 'text-white/75' : 'text-muted-foreground'}`} htmlFor={dark ? 'quick-withdraw-note' : 'withdraw-note'}>Catatan / Keterangan</label>
          <input
            className={`${fieldClass} min-h-9 rounded-md px-2.5 text-xs ${darkInput}`}
            id={dark ? 'quick-withdraw-note' : 'withdraw-note'}
            maxLength={160}
            onChange={(event) => setNote(event.target.value)}
            placeholder="Contoh: Pembelian bahan baku"
            value={note}
          />
        </>
      )}
      {notice && <Notice notice={notice} onDismiss={() => setNotice(null)} />}
      <button className={`flex min-h-8 w-full items-center justify-center gap-1.5 rounded-md px-3 text-[10px] font-semibold transition hover:opacity-90 disabled:opacity-50 ${
        dark ? 'bg-white text-[#2B1E16]' : 'bg-primary text-primary-foreground'
      }`} disabled={busy} type="submit">
        {showPresets ? <ReceiptText aria-hidden="true" className="size-3" /> : <ArrowDownToLine aria-hidden="true" className="size-3" />}
        {busy ? 'Memproses...' : buttonLabel}
      </button>
    </form>
  )
}

export default CashWithdrawalForm
