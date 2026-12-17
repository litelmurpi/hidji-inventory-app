import { accountDraftKey, migrateAccountDraft } from '../utils/accountDrafts.js'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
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
import OfflineBanner from '../components/OfflineBanner.jsx'
import { useAuth } from '../context/useAuth.js'
import { apiBaseUrl } from '../api/config.js'
import { ApiError, ApiNetworkError, apiRequest } from '../services/api.js'
import { useOnlineStatus } from '../hooks/useOnlineStatus.js'

const MENU_CACHE_KEY = 'hidji-pos-menu:' + apiBaseUrl

const FALLBACK_MENUS = [
  { id: 'M01', name: 'Butterscotch Seasalt Cream', category: 'Coffee', priceRegular: 25000, priceLarge: 30000 },
  { id: 'M02', name: 'Iced Hidji', category: 'Coffee', priceRegular: 20000, priceLarge: 25000 },
  { id: 'M03', name: 'Hidjicano', category: 'Coffee', priceRegular: 22000, priceLarge: 27000 },
  { id: 'M04', name: 'Hidji Float', category: 'Coffee', priceRegular: 23000, priceLarge: 28000 },
  { id: 'M05', name: 'Caramel Macchiato', category: 'Coffee', priceRegular: 23000, priceLarge: 28000 },
  { id: 'M06', name: 'Aren Latte', category: 'Coffee', priceRegular: 20000, priceLarge: 25000 },
  { id: 'M07', name: 'Flavour Latte', category: 'Coffee', priceRegular: 22000, priceLarge: 27000 },
  { id: 'M08', name: 'Americano Hot', category: 'Coffee', priceRegular: 15000, priceLarge: null },
  { id: 'M09', name: 'Americano Ice', category: 'Coffee', priceRegular: 15000, priceLarge: 20000 },
  { id: 'M10', name: 'Cafe Latte Hot', category: 'Coffee', priceRegular: 18000, priceLarge: null },
  { id: 'M11', name: 'Cafe Latte Ice', category: 'Coffee', priceRegular: 18000, priceLarge: 23000 },
  { id: 'M12', name: 'Espresso', category: 'Coffee', priceRegular: 5000, priceLarge: null },
  { id: 'M13', name: 'Oat Milk', category: 'Coffee', priceRegular: 5000, priceLarge: null },
  { id: 'M14', name: 'Free Lactose Milk', category: 'Coffee', priceRegular: 5000, priceLarge: null },
  { id: 'M15', name: 'Ice Cream Vanilla', category: 'Coffee', priceRegular: 5000, priceLarge: null },
  { id: 'M16', name: 'Matcha Latte', category: 'Matcha', priceRegular: 20000, priceLarge: 25000 },
  { id: 'M17', name: 'Strawberry Matcha', category: 'Matcha', priceRegular: 23000, priceLarge: 27000 },
  { id: 'M18', name: 'Mango Matcha', category: 'Matcha', priceRegular: 23000, priceLarge: 27000 },
  { id: 'M19', name: 'Pink Matcha', category: 'Matcha', priceRegular: 25000, priceLarge: 30000 },
  { id: 'M20', name: 'Matcha Seasalt Cream', category: 'Matcha', priceRegular: 25000, priceLarge: 30000 },
  { id: 'M21', name: 'Roasted Milktea', category: 'Non-Coffee', priceRegular: 20000, priceLarge: 25000 },
  { id: 'M22', name: 'Hojicha Tea', category: 'Non-Coffee', priceRegular: 15000, priceLarge: 20000 },
  { id: 'M23', name: 'Red Velvet', category: 'Non-Coffee', priceRegular: 20000, priceLarge: 25000 },
  { id: 'M24', name: 'Chocolate', category: 'Non-Coffee', priceRegular: 20000, priceLarge: 25000 },
]

const MENU_IMAGES = {
  M01: 'https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?auto=format&fit=crop&w=640&q=80',
  M02: 'https://images.unsplash.com/photo-1461023058943-07fcbe16d735?auto=format&fit=crop&w=640&q=80',
  M03: 'https://images.unsplash.com/photo-1517701550927-30cf4ba1dba5?auto=format&fit=crop&w=640&q=80',
  M04: 'https://images.unsplash.com/photo-1509042239860-f550ce710b93?auto=format&fit=crop&w=640&q=80',
  M05: 'https://images.unsplash.com/photo-1570968915860-54d5c301fa9f?auto=format&fit=crop&w=640&q=80',
  M06: 'https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?auto=format&fit=crop&w=640&q=80',
  M07: 'https://images.unsplash.com/photo-1442512595331-e89e73853f31?auto=format&fit=crop&w=640&q=80',
  M08: 'https://images.unsplash.com/photo-1517701604599-bb29b565090c?auto=format&fit=crop&w=640&q=80',
  M09: 'https://images.unsplash.com/photo-1498804103079-a6351b050096?auto=format&fit=crop&w=640&q=80',
  M10: 'https://images.unsplash.com/photo-1517701550927-30cf4ba1dba5?auto=format&fit=crop&w=640&q=80',
  M11: 'https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?auto=format&fit=crop&w=640&q=80',
  M12: 'https://images.unsplash.com/photo-1509042239860-f550ce710b93?auto=format&fit=crop&w=640&q=80',
  M13: 'https://images.unsplash.com/photo-1461023058943-07fcbe16d735?auto=format&fit=crop&w=640&q=80',
  M14: 'https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?auto=format&fit=crop&w=640&q=80',
  M15: 'https://images.unsplash.com/photo-1515823064-d6e0c04616a7?auto=format&fit=crop&w=640&q=80',
  M16: 'https://images.unsplash.com/photo-1536256263959-770b48d82b0a?auto=format&fit=crop&w=640&q=80',
  M17: 'https://images.unsplash.com/photo-1515823064-d6e0c04616a7?auto=format&fit=crop&w=640&q=80',
  M18: 'https://images.unsplash.com/photo-1498804103079-a6351b050096?auto=format&fit=crop&w=640&q=80',
  M19: 'https://images.unsplash.com/photo-1442512595331-e89e73853f31?auto=format&fit=crop&w=640&q=80',
  M20: 'https://images.unsplash.com/photo-1570968915860-54d5c301fa9f?auto=format&fit=crop&w=640&q=80',
}

const FALLBACK_MENU_IMAGES = {
  Coffee: 'https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?auto=format&fit=crop&w=640&q=80',
  Matcha: 'https://images.unsplash.com/photo-1515823064-d6e0c04616a7?auto=format&fit=crop&w=640&q=80',
}

const categories = ['Semua', 'Coffee', 'Matcha', 'Non-Coffee', 'Snack']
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
  const canonical = ['Coffee', 'Matcha', 'Non-Coffee', 'Snack'].find(
    (label) => label.toLowerCase() === category?.toLowerCase(),
  )
  if (canonical) return canonical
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

function getFallbackMenuImage(category) {
  return FALLBACK_MENU_IMAGES[category === 'Matcha' ? 'Matcha' : 'Coffee']
}

function menuVariants(menu) {
  if (Array.isArray(menu.variants)) {
    return menu.variants.filter(({ active, bom_status }) => active !== false && (bom_status === 'verified' || bom_status === undefined))
  }
  return [
    { code: 'R', label: 'Reguler (R)', price: menu.priceRegular ?? menu.price_regular },
    { code: 'L', label: 'Large (L)', price: menu.priceLarge ?? menu.price_large },
  ].filter(({ price }) => Number.isFinite(price))
}

function readCheckout(key) {
  try {
    return key ? JSON.parse(sessionStorage.getItem(key)) : null
  } catch {
    return null
  }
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
      variants: menuVariants(menu),
    }
  })
}

function readMenuCache() {
  try {
    const cachedMenus = JSON.parse(localStorage.getItem(MENU_CACHE_KEY) || 'null')
    if (!Array.isArray(cachedMenus)) return null

    return cachedMenus.every((menu) => (
      typeof menu?.id === 'string' &&
      typeof menu.name === 'string' &&
      ['Coffee', 'Matcha', 'Non-Coffee', 'Snack'].includes(menu.category) &&
      Array.isArray(menu.variants) && menu.variants.every((variant) =>
        typeof variant?.code === 'string' && typeof variant.label === 'string' &&
        Number.isInteger(variant.price) && variant.price > 0,
      )
    ))
      ? cachedMenus
      : null
  } catch (error) {
    console.error('Cache menu lokal tidak dapat dibaca.', error)
    return null
  }
}

function writeMenuCache(menuList) {
  try {
    localStorage.setItem(MENU_CACHE_KEY, JSON.stringify(menuList))
  } catch (error) {
    console.error('Cache menu lokal tidak dapat disimpan.', error)
  }
}

function canUseLocalMenuFallback(error) {
  return error instanceof ApiNetworkError ||
    (error instanceof ApiError && error.status === 503)
}

function PosPage() {
  const { user } = useAuth()
  const online = useOnlineStatus()
  const queryClient = useQueryClient()
  const isLocalDemo = import.meta.env.VITE_USE_MOCK === 'true' &&
    (user?.isDemo === true || user?.auth_mode === 'demo')
  const checkoutKey = isLocalDemo ? null : accountDraftKey('hidji-pos-checkout:', user)
  const [checkout, setCheckout] = useState(() => {
    if (checkoutKey) {
      try { migrateAccountDraft('hidji-pos-checkout:', user) } catch { /* Storage may be disabled. */ }
    }
    return readCheckout(checkoutKey)
  })
  const [now, setNow] = useState(() => Date.now())
  const busy = useRef(false)
  const sale = checkout?.sale
  const [menus, setMenus] = useState([])
  const [menusLoading, setMenusLoading] = useState(true)
  const [menuMessage, setMenuMessage] = useState('')
  const [category, setCategory] = useState('Semua')
  const [search, setSearch] = useState('')
  const [menuPage, setMenuPage] = useState(1)
  const menuHeading = useRef(null)
  const cartDialog = useRef(null)
  const [cart, setCart] = useState([])
  const [submitting, setSubmitting] = useState(false)
  const [notice, setNotice] = useState(null)
  const [paymentModalOpen, setPaymentModalOpen] = useState(() => Boolean(checkout))
  const [paymentMethod, setPaymentMethod] = useState('qr')
  const [cashReceivedInput, setCashReceivedInput] = useState('')

  useEffect(() => {
    let active = true

    async function loadMenus() {
      if (isLocalDemo) {
        setMenus(FALLBACK_MENUS)
        setMenusLoading(false)
        return
      }

      const cachedMenus = readMenuCache()
      if (!online) {
        setMenus(cachedMenus ?? [])
        setMenuMessage(cachedMenus ? 'Menampilkan menu terakhir yang tersimpan.' : 'Belum ada menu tersimpan. Sambungkan internet untuk memuat menu.')
        setMenusLoading(false)
        return
      }

      try {
        const response = await apiRequest('/menus', { liveOnly: true })
        const menuList = normalizeMenus(response)
        if (active) {
          setMenus(menuList)
          setMenuMessage('')
          writeMenuCache(menuList)
        }
      } catch (error) {
        if (!active) return
        const fallback = canUseLocalMenuFallback(error) && cachedMenus
        setMenus(fallback || [])
        setMenuMessage(fallback ? 'Menu terbaru gagal dimuat. Menampilkan menu terakhir.' : error.message || 'Menu gagal dimuat.')
      } finally {
        if (active) setMenusLoading(false)
      }
    }

    loadMenus()
    return () => {
      active = false
    }
  }, [isLocalDemo, online])

  const visibleMenus = useMemo(() => {
    const normalizedSearch = search.trim().toLocaleLowerCase('id')
    return menus.filter((menu) => {
      const matchesCategory = category === 'Semua' || menu.category === category
      const matchesSearch = !normalizedSearch ||
        `${menu.name} ${menu.id}`.toLocaleLowerCase('id').includes(normalizedSearch)
      return matchesCategory && matchesSearch
    })
  }, [category, menus, search])

  const pageCount = Math.max(1, Math.ceil(visibleMenus.length / 8))
  const page = Math.min(menuPage, pageCount)
  const pageMenus = visibleMenus.slice((page - 1) * 8, page * 8)

  function changeMenuPage(next) {
    setMenuPage(next)
    menuHeading.current?.focus()
  }

  const itemCount = cart.reduce((total, item) => total + item.qty, 0)
  const totalPrice = cart.reduce((total, item) => total + item.price * item.qty, 0)
  const due = sale?.total ?? totalPrice
  const selectedMethod = sale?.payment_method ?? checkout?.payload?.payment_method ?? paymentMethod
  const remaining = Math.max(0, Math.ceil(((checkout?.deadline ?? now) - now) / 1000))
  const mustRefresh = sale?.review_required || (sale?.status === 'pending' && remaining === 0)
  const cashReceived = Number(cashReceivedInput) || 0
  const cashChange = cashReceived - due
  const cashShortfall = Math.max(due - cashReceived, 0)

  useEffect(() => {
    if (!paymentModalOpen) return undefined

    function handleKeyDown(event) {
      if (event.key === 'Escape' && !submitting && !checkout) {
        setPaymentModalOpen(false)
        setNotice(null)
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [paymentModalOpen, submitting, checkout])

  function openPaymentModal() {
    cartDialog.current?.close()
    setNotice(null)
    setPaymentMethod('qr')
    setCashReceivedInput('')
    setPaymentModalOpen(true)
  }

  function closePaymentModal() {
    if (busy.current || checkout) return
    setPaymentModalOpen(false)
    setNotice(null)
  }

  function setCashReceived(amount) {
    setCashReceivedInput(String(amount))
  }

  function addToCart(menu, { code: variant, price }) {
    if (checkout) return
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
    if (checkout) return
    setCart((currentCart) => currentCart
      .map((item) => (item.key === key ? { ...item, qty: item.qty + delta } : item))
      .filter((item) => item.qty > 0))
  }

  function saveCheckout(next) {
    if (checkoutKey) {
      try {
        if (next) sessionStorage.setItem(checkoutKey, JSON.stringify(next))
        else sessionStorage.removeItem(checkoutKey)
      } catch {
        // Checkout bisa diselesaikan di tab ini jika penyimpanan browser diblokir.
      }
    }
    setCheckout(next)
  }

  function applyReceipt(response, current) {
    const receipt = response?.data
    if (!receipt?.id || !['pending', 'timeout', 'succeeded', 'failed'].includes(receipt.status)) {
      throw new Error('Status pesanan belum bisa dibaca. Coba periksa kembali.')
    }
    if (receipt.status === 'pending' || receipt.status === 'timeout') {
      const timestamp = Date.now()
      setNow(timestamp)
      saveCheckout({
        ...current,
        sale: receipt,
        deadline: timestamp + Math.max(0, Date.parse(receipt.expires_at) - Date.parse(response.server_time)),
      })
      return
    }

    saveCheckout(null)
    void queryClient.invalidateQueries({ queryKey: ['pos-history'] })
    setPaymentModalOpen(false)
    setCashReceivedInput('')
    if (receipt.status === 'succeeded') {
      void queryClient.invalidateQueries({ queryKey: ['pos-dashboard-summary'] })
      void queryClient.invalidateQueries({ queryKey: ['pos-dashboard-recent'] })
      for (const key of ['materials', 'stock-movements', 'dashboard-summary', 'restock-recommendations']) {
        void queryClient.invalidateQueries({ queryKey: [key] })
      }
      setCart([])
      const change = receipt.change == null ? '' : ' Kembalian: ' + formatPrice(receipt.change) + '.'
      setNotice({ type: 'success', message: 'Pembayaran berhasil dikonfirmasi.' + change })
    } else {
      setNotice({ type: 'info', message: 'Pesanan dibatalkan.' })
    }
  }

  useEffect(() => {
    if (sale?.status !== 'pending') return undefined
    const timer = window.setInterval(() => setNow(Date.now()), 250)
    return () => window.clearInterval(timer)
  }, [sale?.status])

  useEffect(() => {
    if (!sale?.id || sale.status !== 'pending' || remaining > 0 || !online || submitting) return undefined
    let active = true
    apiRequest('/sales/' + sale.id, { liveOnly: true })
      .then((response) => {
        if (active && response?.data?.status !== 'pending') applyReceipt(response, checkout)
      })
      .catch(() => {
        if (active) setNotice({ type: 'error', message: 'Status pesanan belum bisa dicek. Coba periksa kembali.' })
      })
    return () => { active = false }
    // Periksa status saat waktu habis atau koneksi pulih.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sale?.id, sale?.status, remaining, online, submitting])

  async function checkoutAction(action) {
    if (busy.current || (!online && !isLocalDemo) || (!checkout && !cart.length)) return
    if (action === 'confirm' && selectedMethod === 'cash' && cashReceived < due) return

    busy.current = true
    setSubmitting(true)
    setNotice(null)
    let current = checkout
    try {
      if (!current) {
        current = { payload: {
          client_request_id: crypto.randomUUID(),
          payment_method: paymentMethod,
          items: cart.map(({ menuId, variant, qty }) => ({ menu_id: menuId, variant, qty })),
        } }
      }

      if (isLocalDemo) {
        await apiRequest('/sales', {
          method: 'POST', body: { ...current.payload, mock_amount: due },
        })
        setCart([])
        setPaymentModalOpen(false)
        setNotice({ type: 'success', message: 'Penjualan demo tercatat.' })
        void queryClient.invalidateQueries({ queryKey: ['pos-dashboard-summary'] })
        void queryClient.invalidateQueries({ queryKey: ['pos-dashboard-recent'] })
        void queryClient.invalidateQueries({ queryKey: ['pos-history'] })
        return
      }

      if (!current.sale) {
        saveCheckout(current)
        applyReceipt(await apiRequest('/sales', { liveOnly: true, method: 'POST', body: current.payload }), current)
        return
      }

      const path = '/sales/' + current.sale.id
      const latest = await apiRequest(path, { liveOnly: true })
      const receipt = latest.data
      applyReceipt(latest, current)
      if (action === 'refresh' || !['pending', 'timeout'].includes(receipt.status)) return
      if (receipt.review_required) return
      if (action === 'confirm' && current.sale.status === 'pending' && receipt.status === 'timeout') return

      const endpoint = action === 'cancel' ? 'cancel' : receipt.status === 'timeout' ? 'confirm-late' : 'confirm'
      const body = action === 'confirm' && receipt.payment_method === 'cash' ? { cash_received: cashReceived } : {}
      applyReceipt(await apiRequest(path + '/' + endpoint, { liveOnly: true, method: 'POST', body }), current)
    } catch (error) {
      if (!current?.sale && error instanceof ApiError &&
          ([400, 422].includes(error.status) || error.code === 'STOCK_UNAVAILABLE')) {
        saveCheckout(null)
      }
      if (current?.sale && error instanceof ApiError && error.status === 409) {
        const latest = await apiRequest('/sales/' + current.sale.id, { liveOnly: true }).catch(() => null)
        if (latest?.data?.status === 'succeeded' || latest?.data?.status === 'failed') {
          applyReceipt(latest, current)
          return
        }
        if (latest) applyReceipt(latest, current)
      }
      setNotice({ type: 'error', message: error instanceof Error ? error.message : 'Pesanan gagal diproses.' })
    } finally {
      busy.current = false
      setSubmitting(false)
    }
  }

  function clearCart() {
    if (checkout) return
    setCart([])
    setNotice(null)
  }

  function renderCart(mobile) {
    return (
      <section className="flex max-h-[inherit] flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
        <div className="flex items-center justify-between border-b border-border p-4 sm:p-5">
          <div className="flex items-center gap-2">
            <ShoppingBag aria-hidden="true" className="size-5 text-foreground" />
            <h2 id={mobile ? "pos-cart-title" : undefined} className="font-semibold text-foreground">Keranjang Pesanan</h2>
          </div>
          <button
            className="min-h-12 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:cursor-not-allowed disabled:opacity-45"
            disabled={!cart.length || Boolean(checkout)}
            onClick={clearCart}
            type="button"
          >
            Kosongkan
          </button>
          {mobile && (
            <button type="button" aria-label="Tutup keranjang" onClick={() => cartDialog.current.close()}
              className="inline-flex size-11 shrink-0 items-center justify-center rounded-[10px] hover:bg-muted focus-visible:ring-2 focus-visible:ring-brand">
              <X className="size-4" aria-hidden="true" />
            </button>
          )}
        </div>

        <div className="min-h-0 flex-1 space-y-3 overflow-y-auto overscroll-contain p-4 sm:p-5">
          {cart.length ? cart.map((item) => (
            <div className="flex items-center justify-between gap-3" key={item.key}>
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-foreground">{item.name}</p>
                <div className="mt-1 flex items-center gap-2">
                  <span className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
                    item.variant === 'R'
                      ? 'bg-brand-soft text-brand'
                      : 'bg-muted text-foreground'
                  }`}>
                    {item.variant}
                  </span>
                  <span className="text-xs tabular-nums text-muted-foreground">{formatPrice(item.price)}</span>
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <button
                  aria-label={`Kurangi ${item.name}`}
                  className="flex size-12 items-center justify-center rounded-[10px] border border-border text-foreground hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-background"
                  onClick={() => changeQuantity(item.key, -1)}
                  type="button"
                >
                  <Minus aria-hidden="true" className="size-3.5" />
                </button>
                <span className="w-5 text-center text-sm font-semibold tabular-nums">{item.qty}</span>
                <button
                  aria-label={`Tambah ${item.name}`}
                  className="flex size-12 items-center justify-center rounded-[10px] border border-border text-foreground hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-background"
                  onClick={() => changeQuantity(item.key, 1)}
                  type="button"
                >
                  <Plus aria-hidden="true" className="size-3.5" />
                </button>
              </div>
            </div>
          )) : (
            <div className="flex h-28 flex-col items-center justify-center text-center text-sm text-muted-foreground">
              <ShoppingBag aria-hidden="true" className="mb-2 size-6 opacity-60" />
              Keranjang masih kosong
            </div>
          )}
        </div>

        <div className="shrink-0 border-t border-border p-4 sm:p-5">
          {notice && !paymentModalOpen && (
            <div
              aria-live="polite"
              className={`mb-4 flex items-start gap-2 rounded-[10px] px-3 py-2.5 text-xs leading-5 ${
                notice.type !== 'error'
                  ? 'bg-aman-soft text-aman'
                  : 'border border-destructive/30 bg-habis-soft text-habis'
              }`}
              role="status"
            >
              {notice.type !== 'error'
                ? <CheckCircle2 aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
                : <AlertCircle aria-hidden="true" className="mt-0.5 size-4 shrink-0" />}
              <span>{notice.message}</span>
            </div>
          )}
          <div className="flex items-center justify-between text-sm text-muted-foreground">
            <span>Total item</span>
            <span className="font-semibold tabular-nums text-foreground">{itemCount} gelas</span>
          </div>
          <div className="mt-2 flex items-center justify-between">
            <span className="font-medium text-foreground">Total</span>
            <span className="text-lg font-bold tabular-nums text-foreground">{formatPrice(totalPrice)}</span>
          </div>
          <button
            className="mt-5 flex min-h-12 w-full items-center justify-center gap-2 rounded-[10px] bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground transition-colors hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:cursor-not-allowed disabled:opacity-45"
            disabled={!cart.length || submitting || (!online && !isLocalDemo)}
            onClick={openPaymentModal}
            type="button"
          >
            Lanjut Pembayaran
          </button>
        </div>
      </section>
    )
  }

  return (
    <div className="min-h-screen overflow-x-hidden bg-background text-foreground">
      <StaffNavbar title="Menu" />
      {!online && <OfflineBanner />}

      <main className="mx-auto max-w-screen-2xl p-4 pb-28 sm:px-6 lg:pb-6">
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-3 lg:gap-6">
          <section className="min-w-0 lg:col-span-2">
            <div className="mb-4">
              <h2 ref={menuHeading} tabIndex={-1} className="scroll-mt-40 text-2xl font-bold tracking-tight text-foreground md:scroll-mt-24">Daftar Menu</h2>
              {menuMessage && (
                <p className="mt-2 rounded-[10px] border border-destructive/30 bg-habis-soft px-3 py-2 text-sm text-habis" role="alert">
                  {menuMessage}
                </p>
              )}
            </div>

            <label className="relative block">
              <Search
                aria-hidden="true"
                className="pointer-events-none absolute left-3.5 top-1/2 size-[18px] -translate-y-1/2 text-muted-foreground"
              />
              <input
                className="min-h-12 w-full rounded-[10px] border border-input bg-card py-3 pl-11 pr-4 text-sm outline-none transition focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-background"
                onChange={(event) => { setSearch(event.target.value); setMenuPage(1) }}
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
                      ? 'bg-primary text-primary-foreground'
                      : 'border border-border bg-card text-muted-foreground hover:bg-muted'
                  }`}
                  key={item}
                  onClick={() => { setCategory(item); setMenuPage(1) }}
                  role="tab"
                  type="button"
                >
                  {item}
                </button>
              ))}
            </div>

            {menusLoading ? (
              <div className="rounded-2xl border border-border bg-card p-4 text-center text-sm text-muted-foreground sm:p-5">
                Memuat menu...
              </div>
            ) : visibleMenus.length ? (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
                {pageMenus.map((menu) => (
                  <article
                    className="flex min-h-48 flex-col rounded-2xl border border-border bg-card p-4 shadow-sm sm:p-5"
                    key={menu.id}
                  >
                    <div className="relative mb-3 h-28 w-full overflow-hidden rounded-[10px] bg-brand-soft">
                      <img
                        alt={menu.name}
                        className="h-full w-full object-cover"
                        loading="lazy"
                        onError={(event) => {
                          const fallbackImage = getFallbackMenuImage(menu.category)
                          if (event.currentTarget.src !== fallbackImage) {
                            event.currentTarget.src = fallbackImage
                          }
                        }}
                        src={MENU_IMAGES[menu.id] || getFallbackMenuImage(menu.category)}
                      />
                      <span className="absolute left-2 top-2 rounded-[10px] bg-card/90 px-2 py-1 font-mono text-[11px] font-semibold tracking-wide text-muted-foreground backdrop-blur-xs">
                        {menu.id}
                      </span>
                      <span className="absolute right-2 top-2 rounded-full bg-card/90 px-2.5 py-1 text-[11px] font-medium text-brand backdrop-blur-xs">
                        {menu.category}
                      </span>
                    </div>
                    <h3 className="mb-4 min-h-10 font-semibold leading-5 text-foreground">
                      {menu.name}
                    </h3>
                    <div className="mt-auto grid grid-cols-2 gap-2">
                      {menuVariants(menu).map((variant) => (
                        <button
                          className="flex min-h-12 flex-col items-center justify-center rounded-[10px] bg-brand-soft px-2 py-2 text-xs font-semibold text-brand transition-colors hover:opacity-90 focus-visible:ring-2 focus-visible:ring-brand disabled:opacity-45"
                          disabled={Boolean(checkout)}
                          key={variant.code}
                          onClick={() => addToCart(menu, variant)}
                          type="button"
                        >
                          <span>+ {variant.label}</span>
                          <span className="mt-1 text-[11px] font-medium tabular-nums">{formatPrice(variant.price)}</span>
                        </button>
                      ))}
                      {menuVariants(menu).length === 0 && (
                        <span className="col-span-2 text-xs text-muted-foreground">Belum tersedia</span>
                      )}
                    </div>
                  </article>
                ))}
              </div>
            ) : (
              <div className="rounded-2xl border border-dashed border-border bg-card p-4 text-center text-sm text-muted-foreground sm:p-5">
                Menu tidak ditemukan.
              </div>
            )}
            {!menusLoading && pageCount > 1 && (
              <nav aria-label="Halaman menu" className="mt-4 flex items-center justify-between gap-2 text-sm">
                <button type="button" disabled={page === 1} onClick={() => changeMenuPage(page - 1)}
                  className="min-h-11 rounded-[10px] border border-border px-3 focus-visible:ring-2 focus-visible:ring-brand disabled:opacity-40">Sebelumnya</button>
                <span role="status" className="tabular-nums">{page} / {pageCount}</span>
                <button type="button" disabled={page === pageCount} onClick={() => changeMenuPage(page + 1)}
                  className="min-h-11 rounded-[10px] border border-border px-3 focus-visible:ring-2 focus-visible:ring-brand disabled:opacity-40">Berikutnya</button>
              </nav>
            )}
          </section>

          <aside className="hidden lg:sticky lg:top-24 lg:block lg:max-h-[calc(100dvh-7rem)] lg:self-start">
            {renderCart(false)}
          </aside>
        </div>
      </main>

      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-card px-4 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] lg:hidden">
        {notice && !paymentModalOpen && <p role="status" className="px-1 pb-1 text-xs text-foreground">{notice.message}</p>}
        <button type="button" aria-haspopup="dialog" onClick={() => cartDialog.current.showModal()}
          className="flex min-h-12 w-full items-center justify-between gap-2 rounded-[10px] bg-primary px-4 text-sm font-semibold text-primary-foreground focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2">
          <span className="flex items-center gap-2">
            <ShoppingBag className="size-4" aria-hidden="true" />
            Keranjang
          </span>
          <span aria-live="polite" className="tabular-nums">{itemCount} item · {formatPrice(totalPrice)}</span>
        </button>
      </div>
      <dialog ref={cartDialog} aria-labelledby="pos-cart-title"
        className="fixed inset-x-0 top-auto bottom-0 m-0 max-h-[85dvh] w-full max-w-none overflow-hidden rounded-t-2xl bg-card p-0 text-foreground backdrop:bg-black/40">
        {renderCart(true)}
      </dialog>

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
            className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-2xl border border-border bg-card p-4 shadow-xl sm:p-5"
            role="dialog"
          >
            <header className="flex items-start justify-between gap-4">
              <div>
                <p className="text-[10px] font-semibold tracking-[0.18em] text-brand">
                  HIDJI COFFEE &amp; MATCHA
                </p>
                <h2 className="mt-1 text-xl font-bold text-foreground" id="payment-modal-title">
                  {sale ? 'Konfirmasi pembayaran' : 'Siapkan pembayaran'}
                </h2>
              </div>
              <button
                aria-label="Tutup konfirmasi pembayaran"
                className="flex size-12 shrink-0 items-center justify-center rounded-[10px] text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:opacity-45"
                disabled={submitting || Boolean(checkout)}
                onClick={closePaymentModal}
                type="button"
              >
                <X aria-hidden="true" className="size-5" />
              </button>
            </header>

            <div className="my-4 rounded-[10px] border border-border bg-muted p-4">
              <p className="text-sm text-muted-foreground">{sale?.items?.reduce((sum, item) => sum + item.qty, 0) ?? itemCount} item pesanan</p>
              <p className="mt-1 text-lg font-bold tabular-nums text-foreground">
                Total Tagihan: {formatPrice(due)}
              </p>
            </div>

            {sale?.status === 'pending' && (
              <p className="mb-4 text-sm font-medium tabular-nums" role="timer">
                Waktu pembayaran {Math.floor(remaining / 60)}:{String(remaining % 60).padStart(2, '0')}
              </p>
            )}
            {sale?.status === 'timeout' && (
              <p className="mb-4 rounded-[10px] bg-muted p-3 text-sm" role="status">
                {sale.review_required ? 'Pembayaran diterima, stok kurang. Hubungi GM.' : 'Waktu pembayaran habis. Stok masih ditahan.'}
              </p>
            )}
            <fieldset disabled={submitting || Boolean(checkout)}>
              <legend className="mb-2 text-sm font-semibold text-foreground">
                Pilih metode pembayaran
              </legend>
              <div className="grid grid-cols-2 gap-3">
                {[
                  { id: 'qr', title: 'QRIS', subtitle: 'Cek di meja kasir', Icon: QrCode },
                  { id: 'cash', title: 'Tunai', subtitle: 'Bayar uang tunai', Icon: Banknote },
                ].map(({ id, title, subtitle, Icon }) => {
                  const isSelected = selectedMethod === id
                  return (
                    <button
                      aria-pressed={isSelected}
                      className={`min-h-12 rounded-[10px] border-2 p-3 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-background ${
                        isSelected
                          ? 'border-primary bg-muted'
                          : 'border-border bg-card hover:bg-muted'
                      }`}
                      key={id}
                      onClick={() => {
                        setPaymentMethod(id)
                        setNotice(null)
                      }}
                      type="button"
                    >
                      <span className="flex items-center justify-between gap-2">
                        <Icon aria-hidden="true" className="size-5 text-foreground" />
                        {isSelected && <CheckCircle2 aria-hidden="true" className="size-4 text-brand" />}
                      </span>
                      <span className="mt-2 block text-sm font-semibold text-foreground">{title}</span>
                      <span className="mt-0.5 block text-xs text-muted-foreground">{subtitle}</span>
                    </button>
                  )
                })}
              </div>
            </fieldset>

            {(sale || isLocalDemo) && (selectedMethod === 'qr' ? (
              <div className="mt-4 flex items-center gap-2.5 rounded-[10px] border border-border bg-muted p-3.5 text-xs text-foreground">
                <AlertCircle aria-hidden="true" className="size-4 shrink-0" />
                <span>Pastikan pembayaran QRIS pelanggan sudah masuk sebelum konfirmasi.</span>
              </div>
            ) : (
              <div className="mt-4">
                <label className="mb-2 block text-sm font-medium text-foreground" htmlFor="cash-received">
                  Uang Diterima (Rp)
                </label>
                <input
                  autoComplete="off"
                  className="min-h-12 w-full rounded-[10px] border border-input bg-card px-4 py-2.5 text-sm tabular-nums text-foreground outline-none transition focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-background"
                  id="cash-received"
                  inputMode="numeric"
                  onChange={(event) => setCashReceivedInput(event.target.value.replace(/\D/g, ''))}
                  placeholder="Masukkan nominal"
                  value={cashReceivedInput ? numberFormatter.format(cashReceived) : ''}
                />
                <div className="mt-2 grid grid-cols-4 gap-2">
                  {[
                    { label: 'Uang Pas', amount: due },
                    { label: 'Rp 20.000', amount: 20000 },
                    { label: 'Rp 50.000', amount: 50000 },
                    { label: 'Rp 100.000', amount: 100000 },
                  ].map(({ label, amount }) => (
                    <button
                      className="min-h-12 rounded-[10px] border border-input px-1 text-[10px] font-medium text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-background sm:text-xs"
                      key={label}
                      onClick={() => setCashReceived(amount)}
                      type="button"
                    >
                      {label}
                    </button>
                  ))}
                </div>
                {cashReceived >= due ? (
                  <div className="mt-3 rounded-[10px] border border-brand/30 bg-brand-soft p-3.5 font-semibold tabular-nums text-brand">
                    Kembalian: {formatPrice(cashChange)}
                  </div>
                ) : (
                  <div className="mt-3 rounded-[10px] border border-destructive/30 bg-habis-soft p-3 text-xs tabular-nums text-habis">
                    Uang tunai masih kurang {formatPrice(cashShortfall)}
                  </div>
                )}
              </div>
            ))}

            {notice?.type === 'error' && (
              <div
                aria-live="polite"
                className="mt-4 flex items-start gap-2 rounded-[10px] border border-destructive/30 bg-habis-soft px-3 py-2.5 text-xs leading-5 text-habis"
                role="alert"
              >
                <AlertCircle aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
                <span>{notice.message}</span>
              </div>
            )}

            <div className="mt-5 grid grid-cols-2 gap-3">
              <button
                className="min-h-12 rounded-[10px] border border-input px-4 text-sm font-semibold text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:opacity-45"
                disabled={submitting || Boolean(checkout && (!sale || !online || sale.review_required))}
                onClick={sale ? () => checkoutAction('cancel') : closePaymentModal}
                type="button"
              >
                {sale ? 'Batalkan pesanan' : 'Batal'}
              </button>
              <button
                className="min-h-12 rounded-[10px] bg-primary px-4 text-sm font-semibold text-primary-foreground transition-colors hover:opacity-90 focus-visible:ring-2 focus-visible:ring-brand disabled:cursor-not-allowed disabled:opacity-45"
                disabled={submitting || (!online && !isLocalDemo) ||
                  ((sale || isLocalDemo) && selectedMethod === 'cash' && cashReceived < due && !mustRefresh)}
                onClick={() => checkoutAction(mustRefresh ? 'refresh' : sale || isLocalDemo ? 'confirm' : 'create')}
                type="button"
              >
                {submitting ? 'Memproses…'
                  : mustRefresh ? 'Periksa status'
                  : sale || isLocalDemo ? 'Konfirmasi pembayaran'
                  : checkout ? 'Coba lagi' : 'Buat pesanan'}
              </button>
            </div>
          </section>
        </div>
      )}
    </div>
  )
}

export default PosPage
