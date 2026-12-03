import { useEffect, useMemo, useState } from 'react'
import {
  AlertCircle,
  Banknote,
  CheckCircle2,
  Minus,
  Plus,
  QrCode,
  Search,
  ShoppingBag,
  X,
} from 'lucide-react'
import StaffNavbar from '../components/StaffNavbar.jsx'
import { ApiError, ApiNetworkError, apiRequest } from '../services/api.js'

const fallbackMenus = [
  { id: 'M01', name: 'Espresso', category: 'Coffee', priceRegular: 15000, priceLarge: 20000 },
  { id: 'M02', name: 'Americano', category: 'Coffee', priceRegular: 15000, priceLarge: 20000 },
  { id: 'M03', name: 'Cafe Latte Ice', category: 'Coffee', priceRegular: 18000, priceLarge: 23000 },
  { id: 'M04', name: 'Aren Latte', category: 'Coffee', priceRegular: 20000, priceLarge: 25000 },
  { id: 'M05', name: 'Caramel Macchiato', category: 'Coffee', priceRegular: 23000, priceLarge: 28000 },
  { id: 'M06', name: 'Cappuccino', category: 'Coffee', priceRegular: 20000, priceLarge: 25000 },
  { id: 'M07', name: 'Flavour Latte', category: 'Coffee', priceRegular: 22000, priceLarge: 27000 },
  { id: 'M15', name: 'Matcha Latte', category: 'Matcha', priceRegular: 20000, priceLarge: 25000 },
  { id: 'M16', name: 'Dirty Matcha', category: 'Matcha', priceRegular: 23000, priceLarge: 28000 },
  { id: 'M17', name: 'Matcha Espresso Fusion', category: 'Matcha', priceRegular: 25000, priceLarge: 30000 },
  { id: 'M21', name: 'Lemon Tea', category: 'Non-Coffee', priceRegular: 15000, priceLarge: 20000 },
  { id: 'M22', name: 'Lychee Tea', category: 'Non-Coffee', priceRegular: 18000, priceLarge: 23000 },
]

const categories = ['Semua', 'Coffee', 'Matcha', 'Non-Coffee']
const currencyFormatter = new Intl.NumberFormat('id-ID', {
  style: 'currency',
  currency: 'IDR',
  maximumFractionDigits: 0,
})
const numberFormatter = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 0 })

function formatPrice(price) {
  return price === null ? 'Harga belum tersedia' : currencyFormatter.format(price)
}

function normalizeCategory(category, name) {
  const value = `${category || ''} ${name || ''}`.toLowerCase()
  if (value.includes('matcha')) return 'Matcha'
  if (
    value.includes('tea') ||
    value.includes('teh') ||
    value.includes('lemon') ||
    value.includes('lychee') ||
    value.includes('non-coffee')
  ) {
    return 'Non-Coffee'
  }
  return 'Coffee'
}

function readPrice(menu, variant) {
  const isRegular = variant === 'R'
  const thousandKey = isRegular ? 'price_regular_k' : 'price_large_k'
  const candidates = [
    { value: menu[isRegular ? 'price_regular' : 'price_large'], inThousands: false },
    { value: menu[isRegular ? 'regular_price' : 'large_price'], inThousands: false },
    { value: menu.prices?.[variant] ?? menu.prices?.[isRegular ? 'regular' : 'large'], inThousands: false },
    { value: menu[thousandKey], inThousands: true },
  ]

  for (const candidate of candidates) {
    if (candidate.value === null || candidate.value === undefined || candidate.value === '') continue
    const price = Number(candidate.value)
    if (Number.isFinite(price)) return candidate.inThousands ? price * 1000 : price
  }

  return null
}

function normalizeMenus(response) {
  const records = Array.isArray(response)
    ? response
    : response?.menus || response?.data?.menus || response?.data || response?.items

  if (!Array.isArray(records)) {
    throw new Error('Format daftar menu dari server tidak dikenali.')
  }

  return records.map((menu) => {
    const id = menu.id || menu.menu_id
    const name = menu.name || menu.menu_name

    if (typeof id !== 'string' || typeof name !== 'string') {
      throw new Error('Data menu dari server belum lengkap.')
    }

    return {
      id,
      name,
      category: normalizeCategory(menu.category, name),
      priceRegular: readPrice(menu, 'R'),
      priceLarge: readPrice(menu, 'L'),
    }
  })
}

function PosPage() {
  const [menus, setMenus] = useState([])
  const [menusLoading, setMenusLoading] = useState(true)
  const [usingFallback, setUsingFallback] = useState(false)
  const [menuMessage, setMenuMessage] = useState('')
  const [category, setCategory] = useState('Semua')
  const [search, setSearch] = useState('')
  const [cart, setCart] = useState([])
  const [submitting, setSubmitting] = useState(false)
  const [notice, setNotice] = useState(null)
  const [paymentModalOpen, setPaymentModalOpen] = useState(false)
  const [paymentMethod, setPaymentMethod] = useState('qris')
  const [cashReceivedInput, setCashReceivedInput] = useState('')

  useEffect(() => {
    let active = true

    async function loadMenus() {
      try {
        const response = await apiRequest('/menus')
        const menuList = normalizeMenus(response)
        if (active) {
          setMenus(menuList)
          setUsingFallback(false)
          setMenuMessage('')
        }
      } catch (error) {
        const canUseFallback = error instanceof ApiNetworkError ||
          (error instanceof ApiError && error.status === 404)

        if (active && canUseFallback) {
          setMenus(fallbackMenus)
          setUsingFallback(true)
          setMenuMessage('Katalog dan harga demo ditampilkan untuk uji coba.')
        } else if (active) {
          setMenuMessage(error instanceof Error ? error.message : 'Menu gagal dimuat.')
        }
      } finally {
        if (active) setMenusLoading(false)
      }
    }

    loadMenus()
    return () => {
      active = false
    }
  }, [])

  const visibleMenus = useMemo(() => {
    const normalizedSearch = search.trim().toLocaleLowerCase('id')
    return menus.filter((menu) => {
      const matchesCategory = category === 'Semua' || menu.category === category
      const matchesSearch = !normalizedSearch ||
        `${menu.name} ${menu.id}`.toLocaleLowerCase('id').includes(normalizedSearch)
      return matchesCategory && matchesSearch
    })
  }, [category, menus, search])

  const itemCount = cart.reduce((total, item) => total + item.qty, 0)
  const totalPrice = cart.reduce((total, item) => total + item.price * item.qty, 0)
  const cashReceived = Number(cashReceivedInput) || 0
  const cashChange = cashReceived - totalPrice
  const cashShortfall = Math.max(totalPrice - cashReceived, 0)

  useEffect(() => {
    if (!paymentModalOpen) return undefined

    function handleKeyDown(event) {
      if (event.key === 'Escape' && !submitting) {
        setPaymentModalOpen(false)
        setNotice(null)
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [paymentModalOpen, submitting])

  function openPaymentModal() {
    setNotice(null)
    setPaymentMethod('qris')
    setCashReceivedInput('')
    setPaymentModalOpen(true)
  }

  function closePaymentModal() {
    if (submitting) return
    setPaymentModalOpen(false)
    setNotice(null)
  }

  function setCashReceived(amount) {
    setCashReceivedInput(String(amount))
  }

  function addToCart(menu, variant) {
    const price = variant === 'R' ? menu.priceRegular : menu.priceLarge
    if (price === null) {
      setNotice({ type: 'error', message: `Harga varian ${variant} untuk ${menu.name} belum tersedia.` })
      return
    }

    const key = `${menu.id}-${variant}`
    setNotice(null)
    setCart((currentCart) => {
      const existing = currentCart.find((item) => item.key === key)
      if (existing) {
        return currentCart.map((item) => (
          item.key === key ? { ...item, qty: item.qty + 1 } : item
        ))
      }

      return [...currentCart, {
        key,
        menuId: menu.id,
        name: menu.name,
        variant,
        price,
        qty: 1,
      }]
    })
  }

  function changeQuantity(key, delta) {
    setCart((currentCart) => currentCart
      .map((item) => (item.key === key ? { ...item, qty: item.qty + delta } : item))
      .filter((item) => item.qty > 0))
  }

  async function confirmSale() {
    if (!cart.length || submitting) return
    if (paymentMethod === 'cash' && cashReceived < totalPrice) return
    if (!globalThis.crypto?.randomUUID) {
      setNotice({ type: 'error', message: 'Browser ini tidak mendukung ID transaksi yang aman.' })
      return
    }

    setSubmitting(true)
    setNotice(null)

    const payload = {
      client_request_id: globalThis.crypto.randomUUID(),
      sold_at: new Date().toISOString(),
      payment_method: paymentMethod,
      items: cart.map(({ menuId, variant, qty }) => ({
        menu_id: menuId,
        variant,
        qty,
      })),
    }
    const changeMessage = paymentMethod === 'cash'
      ? ` Kembalian: ${formatPrice(cashChange)}.`
      : ''

    try {
      const response = await apiRequest('/sales', { method: 'POST', body: payload })
      const queued = response?.queued === true
      setNotice({
        type: 'success',
        message: queued
          ? `Penjualan tersimpan di antrean dan akan dikirim saat koneksi pulih.${changeMessage}`
          : `Penjualan berhasil dikonfirmasi.${changeMessage}`,
      })
      setCart([])
      setPaymentModalOpen(false)
      setPaymentMethod('qris')
      setCashReceivedInput('')
    } catch (error) {
      if (error instanceof ApiError && error.status === 404) {
        setNotice({
          type: 'success',
          message: `Endpoint penjualan belum tersedia. Transaksi disimulasikan secara lokal.${changeMessage}`,
        })
        setCart([])
        setPaymentModalOpen(false)
        setPaymentMethod('qris')
        setCashReceivedInput('')
      } else {
        setNotice({
          type: 'error',
          message: error instanceof Error ? error.message : 'Penjualan gagal dikirim.',
        })
      }
    } finally {
      setSubmitting(false)
    }
  }

  function clearCart() {
    setCart([])
    setNotice(null)
  }

  return (
    <div className="min-h-screen bg-[#FAF8F5] text-[#291D1A]">
      <StaffNavbar title="Kasir" />

      <main className="mx-auto max-w-screen-2xl p-4 sm:p-6">
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-3 lg:gap-6">
          <section className="min-w-0 lg:col-span-2">
            <div className="mb-4">
              <h2 className="text-xl font-semibold text-[#4A1C12]">Daftar Menu</h2>
              {usingFallback && (
                <p className="mt-1 text-xs text-[#6E625E]">{menuMessage}</p>
              )}
              {!usingFallback && menuMessage && (
                <p className="mt-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800" role="alert">
                  {menuMessage}
                </p>
              )}
            </div>

            <label className="relative block">
              <Search
                aria-hidden="true"
                className="pointer-events-none absolute left-3.5 top-1/2 size-[18px] -translate-y-1/2 text-[#8C827C]"
              />
              <input
                className="w-full rounded-xl border border-[#E5DFD7] bg-white py-3 pl-11 pr-4 text-sm outline-none transition focus:border-[#4A7C59] focus:ring-4 focus:ring-[#4A7C59]/10"
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Cari nama menu atau kode..."
                type="search"
                value={search}
              />
            </label>

            <div aria-label="Filter kategori menu" className="my-4 flex gap-2 overflow-x-auto pb-1" role="tablist">
              {categories.map((item) => (
                <button
                  aria-selected={category === item}
                  className={`shrink-0 rounded-full px-4 py-2 text-sm font-medium transition-colors ${
                    category === item
                      ? 'bg-[#4A1C12] text-white'
                      : 'border border-[#E5DFD7] bg-white text-[#6E625E] hover:bg-[#EAEFE8]'
                  }`}
                  key={item}
                  onClick={() => setCategory(item)}
                  role="tab"
                  type="button"
                >
                  {item}
                </button>
              ))}
            </div>

            {menusLoading ? (
              <div className="rounded-2xl border border-[#E5DFD7] bg-white p-8 text-center text-sm text-[#6E625E]">
                Memuat menu...
              </div>
            ) : visibleMenus.length ? (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
                {visibleMenus.map((menu) => (
                  <article
                    className="flex min-h-48 flex-col rounded-2xl border border-[#E5DFD7] bg-white p-4 shadow-sm"
                    key={menu.id}
                  >
                    <div className="mb-3 flex items-start justify-between gap-2">
                      <span className="rounded-md bg-[#FAF8F5] px-2 py-1 text-[11px] font-semibold tracking-wide text-[#6E625E]">
                        {menu.id}
                      </span>
                      <span className="rounded-full bg-[#EAEFE8] px-2.5 py-1 text-[11px] font-medium text-[#4A7C59]">
                        {menu.category}
                      </span>
                    </div>
                    <h3 className="mb-4 min-h-10 font-semibold leading-5 text-[#291D1A]">
                      {menu.name}
                    </h3>
                    <div className="mt-auto grid grid-cols-2 gap-2">
                      <button
                        className="flex min-h-14 flex-col items-center justify-center rounded-xl bg-[#EAEFE8] px-2 py-2 text-xs font-semibold text-[#4A7C59] transition-colors hover:bg-[#DCE3D9] disabled:cursor-not-allowed disabled:opacity-50"
                        disabled={menu.priceRegular === null}
                        onClick={() => addToCart(menu, 'R')}
                        type="button"
                      >
                        <span>+ Reguler (R)</span>
                        <span className="mt-1 text-[11px] font-medium">{formatPrice(menu.priceRegular)}</span>
                      </button>
                      <button
                        className="flex min-h-14 flex-col items-center justify-center rounded-xl bg-[#F5EFEA] px-2 py-2 text-xs font-semibold text-[#4A1C12] transition-colors hover:bg-[#EFE3DA] disabled:cursor-not-allowed disabled:opacity-50"
                        disabled={menu.priceLarge === null}
                        onClick={() => addToCart(menu, 'L')}
                        type="button"
                      >
                        <span>+ Large (L)</span>
                        <span className="mt-1 text-[11px] font-medium">{formatPrice(menu.priceLarge)}</span>
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            ) : (
              <div className="rounded-2xl border border-dashed border-[#E5DFD7] bg-white p-8 text-center text-sm text-[#6E625E]">
                Menu tidak ditemukan.
              </div>
            )}
          </section>

          <aside className="lg:sticky lg:top-24 lg:self-start">
            <section className="overflow-hidden rounded-2xl border border-[#E5DFD7] bg-white shadow-sm">
              <div className="flex items-center justify-between border-b border-[#E5DFD7] px-4 py-4 sm:px-5">
                <div className="flex items-center gap-2">
                  <ShoppingBag aria-hidden="true" className="size-5 text-[#4A1C12]" />
                  <h2 className="font-semibold text-[#4A1C12]">Keranjang Pesanan</h2>
                </div>
                <button
                  className="text-xs font-medium text-[#6E625E] transition-colors hover:text-[#4A1C12] disabled:cursor-not-allowed disabled:opacity-40"
                  disabled={!cart.length}
                  onClick={clearCart}
                  type="button"
                >
                  Kosongkan
                </button>
              </div>

              <div className="max-h-[45vh] min-h-36 space-y-3 overflow-y-auto p-4 sm:p-5">
                {cart.length ? cart.map((item) => (
                  <div className="flex items-center justify-between gap-3" key={item.key}>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-[#291D1A]">{item.name}</p>
                      <div className="mt-1 flex items-center gap-2">
                        <span className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
                          item.variant === 'R'
                            ? 'bg-[#EAEFE8] text-[#4A7C59]'
                            : 'bg-[#F5EFEA] text-[#4A1C12]'
                        }`}>
                          {item.variant}
                        </span>
                        <span className="text-xs text-[#6E625E]">{formatPrice(item.price)}</span>
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <button
                        aria-label={`Kurangi ${item.name}`}
                        className="flex size-8 items-center justify-center rounded-lg border border-[#E5DFD7] text-[#4A1C12] hover:bg-[#FAF8F5]"
                        onClick={() => changeQuantity(item.key, -1)}
                        type="button"
                      >
                        <Minus aria-hidden="true" className="size-3.5" />
                      </button>
                      <span className="w-5 text-center text-sm font-semibold">{item.qty}</span>
                      <button
                        aria-label={`Tambah ${item.name}`}
                        className="flex size-8 items-center justify-center rounded-lg border border-[#E5DFD7] text-[#4A1C12] hover:bg-[#FAF8F5]"
                        onClick={() => changeQuantity(item.key, 1)}
                        type="button"
                      >
                        <Plus aria-hidden="true" className="size-3.5" />
                      </button>
                    </div>
                  </div>
                )) : (
                  <div className="flex h-28 flex-col items-center justify-center text-center text-sm text-[#8C827C]">
                    <ShoppingBag aria-hidden="true" className="mb-2 size-6 opacity-60" />
                    Keranjang masih kosong
                  </div>
                )}
              </div>

              <div className="border-t border-[#E5DFD7] p-4 sm:p-5">
                {notice && !paymentModalOpen && (
                  <div
                    aria-live="polite"
                    className={`mb-4 flex items-start gap-2 rounded-xl px-3 py-2.5 text-xs leading-5 ${
                      notice.type === 'success'
                        ? 'bg-[#EAEFE8] text-[#365C41]'
                        : 'border border-red-200 bg-red-50 text-red-800'
                    }`}
                    role="status"
                  >
                    {notice.type === 'success'
                      ? <CheckCircle2 aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
                      : <AlertCircle aria-hidden="true" className="mt-0.5 size-4 shrink-0" />}
                    <span>{notice.message}</span>
                  </div>
                )}
                <div className="flex items-center justify-between text-sm text-[#6E625E]">
                  <span>Total item</span>
                  <span className="font-semibold text-[#291D1A]">{itemCount} gelas</span>
                </div>
                <div className="mt-2 flex items-center justify-between">
                  <span className="font-medium text-[#291D1A]">Total</span>
                  <span className="text-lg font-bold text-[#4A1C12]">{formatPrice(totalPrice)}</span>
                </div>
                <button
                  className="mt-5 flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#4A1C12] px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#36130C] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4A7C59] disabled:cursor-not-allowed disabled:opacity-50"
                  disabled={!cart.length || submitting}
                  onClick={openPaymentModal}
                  type="button"
                >
                  Lanjut Pembayaran
                </button>
              </div>
            </section>
          </aside>
        </div>
      </main>

      {paymentModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-[1px]"
          onClick={(event) => {
            if (event.target === event.currentTarget) closePaymentModal()
          }}
        >
          <section
            aria-labelledby="payment-modal-title"
            aria-modal="true"
            className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-2xl border border-[#E5DFD7] bg-white p-6 shadow-xl"
            role="dialog"
          >
            <header className="flex items-start justify-between gap-4">
              <div>
                <p className="text-[10px] font-semibold tracking-[0.18em] text-[#4A7C59]">
                  HIDJI COFFEE &amp; MATCHA
                </p>
                <h2 className="mt-1 text-xl font-bold text-[#4A1C12]" id="payment-modal-title">
                  Konfirmasi Pembayaran
                </h2>
              </div>
              <button
                aria-label="Tutup konfirmasi pembayaran"
                className="flex size-9 shrink-0 items-center justify-center rounded-lg text-[#6E625E] transition-colors hover:bg-[#FAF8F5] hover:text-[#4A1C12] focus-visible:outline-2 focus-visible:outline-[#4A7C59] disabled:opacity-50"
                disabled={submitting}
                onClick={closePaymentModal}
                type="button"
              >
                <X aria-hidden="true" className="size-5" />
              </button>
            </header>

            <div className="my-4 rounded-xl border border-[#E5DFD7] bg-[#FAF8F5] p-4">
              <p className="text-sm text-[#6E625E]">{itemCount} item pesanan</p>
              <p className="mt-1 text-lg font-bold text-[#4A1C12]">
                Total Tagihan: {formatPrice(totalPrice)}
              </p>
            </div>

            <fieldset>
              <legend className="mb-2 text-sm font-semibold text-[#291D1A]">
                Pilih metode pembayaran
              </legend>
              <div className="grid grid-cols-2 gap-3">
                {[
                  { id: 'qris', title: 'QRIS', subtitle: 'Cek di meja kasir', Icon: QrCode },
                  { id: 'cash', title: 'Tunai', subtitle: 'Bayar uang tunai', Icon: Banknote },
                ].map(({ id, title, subtitle, Icon }) => {
                  const isSelected = paymentMethod === id
                  return (
                    <button
                      aria-pressed={isSelected}
                      className={`rounded-xl border-2 p-3 text-left transition-colors ${
                        isSelected
                          ? 'border-2 border-[#4A1C12] bg-[#FAF8F5]'
                          : 'border-[#E5DFD7] bg-white hover:bg-[#FAF8F5]'
                      }`}
                      key={id}
                      onClick={() => {
                        setPaymentMethod(id)
                        setNotice(null)
                      }}
                      type="button"
                    >
                      <span className="flex items-center justify-between gap-2">
                        <Icon aria-hidden="true" className="size-5 text-[#4A1C12]" />
                        {isSelected && <CheckCircle2 aria-hidden="true" className="size-4 text-[#4A7C59]" />}
                      </span>
                      <span className="mt-2 block text-sm font-semibold text-[#291D1A]">{title}</span>
                      <span className="mt-0.5 block text-xs text-[#6E625E]">{subtitle}</span>
                    </button>
                  )
                })}
              </div>
            </fieldset>

            {paymentMethod === 'qris' ? (
              <div className="mt-4 flex items-center gap-2.5 rounded-xl border border-[#E5DFD7] bg-[#FAF8F5] p-3.5 text-xs text-[#4A1C12]/80">
                <AlertCircle aria-hidden="true" className="size-4 shrink-0" />
                <span>Pastikan pembayaran QRIS pelanggan sudah masuk sebelum konfirmasi.</span>
              </div>
            ) : (
              <div className="mt-4">
                <label className="mb-2 block text-sm font-medium text-[#291D1A]" htmlFor="cash-received">
                  Uang Diterima (Rp)
                </label>
                <input
                  autoComplete="off"
                  className="w-full rounded-xl border border-[#DFD9D0] px-4 py-2.5 text-sm text-[#291D1A] outline-none transition focus:border-[#4A7C59] focus:ring-4 focus:ring-[#4A7C59]/15"
                  id="cash-received"
                  inputMode="numeric"
                  onChange={(event) => setCashReceivedInput(event.target.value.replace(/\D/g, ''))}
                  placeholder="Masukkan nominal"
                  value={cashReceivedInput ? numberFormatter.format(cashReceived) : ''}
                />
                <div className="mt-2 grid grid-cols-4 gap-2">
                  {[
                    { label: 'Uang Pas', amount: totalPrice },
                    { label: 'Rp 20.000', amount: 20000 },
                    { label: 'Rp 50.000', amount: 50000 },
                    { label: 'Rp 100.000', amount: 100000 },
                  ].map(({ label, amount }) => (
                    <button
                      className="min-h-9 rounded-lg border border-[#DFD9D0] px-1 text-[10px] font-medium text-[#4A1C12] transition-colors hover:bg-[#FAF8F5] sm:text-xs"
                      key={label}
                      onClick={() => setCashReceived(amount)}
                      type="button"
                    >
                      {label}
                    </button>
                  ))}
                </div>
                {cashReceived >= totalPrice ? (
                  <div className="mt-3 rounded-xl border border-[#4A7C59]/30 bg-[#EAEFE8] p-3.5 font-semibold text-[#2E523A]">
                    Kembalian: {formatPrice(cashChange)}
                  </div>
                ) : (
                  <div className="mt-3 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700">
                    Uang tunai masih kurang {formatPrice(cashShortfall)}
                  </div>
                )}
              </div>
            )}

            {notice?.type === 'error' && (
              <div
                aria-live="polite"
                className="mt-4 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2.5 text-xs leading-5 text-red-800"
                role="alert"
              >
                <AlertCircle aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
                <span>{notice.message}</span>
              </div>
            )}

            <div className="mt-5 grid grid-cols-2 gap-3">
              <button
                className="min-h-11 rounded-xl border border-[#DFD9D0] px-4 text-sm font-semibold text-[#4A1C12] transition-colors hover:bg-[#FAF8F5] disabled:opacity-50"
                disabled={submitting}
                onClick={closePaymentModal}
                type="button"
              >
                Batal
              </button>
              <button
                className="min-h-11 rounded-xl bg-[#4A1C12] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#36130C] disabled:cursor-not-allowed disabled:opacity-50"
                disabled={
                  submitting ||
                  (paymentMethod === 'cash' && cashReceived < totalPrice)
                }
                onClick={confirmSale}
                type="button"
              >
                {submitting
                  ? 'Memproses...'
                  : paymentMethod === 'qris'
                    ? 'Konfirmasi QRIS'
                    : 'Selesaikan Tunai'}
              </button>
            </div>
          </section>
        </div>
      )}
    </div>
  )
}

export default PosPage
