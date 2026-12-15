const STORAGE_KEY = 'hidji-gm-demo-data'

const today = new Date()
const dayOffset = (amount) => {
  const date = new Date(today)
  date.setDate(date.getDate() + amount)
  return date.toISOString().slice(0, 10)
}

function initialData() {
  return {
    cashBalance: 1265000,
    cashInToday: 412000,
    salesToday: 950000,
    salesCash: 412000,
    salesQr: 538000,
    transactionCount: 43,
    sales: [
      {
        id: 'POS-0143',
        sold_at: new Date(today.getTime() - 12 * 60000).toISOString(),
        payment_method: 'qris',
        amount: 47000,
        items: [{ menu_name: 'Matcha Latte (R)', quantity: 1 }, { menu_name: 'Butterscotch Seasalt Cream (R)', quantity: 1 }],
      },
      {
        id: 'POS-0142',
        sold_at: new Date(today.getTime() - 28 * 60000).toISOString(),
        payment_method: 'cash',
        amount: 40000,
        items: [{ menu_name: 'Aren Latte (R)', quantity: 2 }],
      },
      {
        id: 'POS-0141',
        sold_at: new Date(today.getTime() - 52 * 60000).toISOString(),
        payment_method: 'qris',
        amount: 43000,
        items: [{ menu_name: 'Butterscotch Seasalt Cream (R)', quantity: 1 }, { menu_name: 'Butter Croissant', quantity: 1 }],
      },
      {
        id: 'POS-0140',
        sold_at: new Date(today.getTime() - 95 * 60000).toISOString(),
        payment_method: 'cash',
        amount: 22000,
        items: [{ menu_name: 'Matcha Latte (R)', quantity: 1 }],
      },
    ],
    stockStatus: { out: 1, low: 3, safe: 9, total: 13 },
    criticalMaterials: [
      { id: 'm-1', name: 'Cup Reguler', stock: 0, unit: 'pcs', minimum: 200, status: 'Habis' },
      { id: 'm-2', name: 'Susu UHT', stock: 1500, unit: 'ml', minimum: 3000, status: 'Menipis' },
      { id: 'm-3', name: 'Sirup karamel', stock: 125, unit: 'ml', minimum: 500, status: 'Menipis' },
      { id: 'm-4', name: 'Matcha latte blend', stock: 180, unit: 'gram', minimum: 200, status: 'Menipis' },
    ],
    forecast: Array.from({ length: 14 }, (_, index) => ({
      date: dayOffset(index - 6),
      amount: index < 7 ? 1650000 + ((index * 173000) % 740000) : 2250000 + ((index * 119000) % 620000),
      status: index < 7 ? 'actual' : 'forecast',
    })),
    menus: [
      { id: 'menu-1', name: 'Butterscotch Seasalt Cream', category: 'Coffee', price: 25000, active: true, recipe: [{ material: 'Biji Kopi House Blend', qty: 18, unit: 'gram' }, { material: 'Susu UHT Full Cream', qty: 150, unit: 'ml' }] },
      { id: 'menu-2', name: 'Matcha Latte', category: 'Matcha', price: 22000, active: true, recipe_verified: true, recipe: [{ material: 'Bubuk Matcha Ceremonial', qty: 4, unit: 'gram' }, { material: 'Susu UHT Full Cream', qty: 180, unit: 'ml' }] },
      { id: 'menu-3', name: 'Aren Latte', category: 'Coffee', price: 20000, active: true, recipe_verified: true, recipe: [{ material: 'Biji Kopi House Blend', qty: 18, unit: 'gram' }, { material: 'Gula Aren Cair', qty: 20, unit: 'ml' }] },
      { id: 'menu-4', name: 'Hojicha Tea', category: 'Non-Coffee', price: 18000, active: true, recipe_verified: true, recipe: [{ material: 'Bubuk Hojicha', qty: 5, unit: 'gram' }] },
      { id: 'menu-5', name: 'Butter Croissant', category: 'Snack', price: 18000, active: true, recipe: [{ material: 'Butter Croissant', qty: 1, unit: 'pcs' }] },
    ],
    materials: ['Biji Kopi House Blend', 'Bubuk Matcha Ceremonial', 'Susu UHT Full Cream', 'Susu Oat', 'Gula Aren Cair', 'Sirup Vanilla', 'Bubuk Hojicha', 'Butter Croissant'],
    withdrawals: [
      { id: 'cash-1', amount: 150000, note: 'Pembelian kebutuhan operasional', by: 'General Manager Demo', created_at: new Date(today.getTime() - 3600000).toISOString() },
      { id: 'cash-8', amount: 50000, note: 'Biaya operasional', by: 'Rani Putri', created_at: new Date(today.getTime() - 5400000).toISOString() },
      { id: 'cash-2', amount: 75000, note: 'Uang kembalian', by: 'Rani Putri', created_at: new Date(today.getTime() - 86400000).toISOString() },
      { id: 'cash-3', amount: 200000, note: 'Setor kas harian', by: 'General Manager Demo', created_at: new Date(today.getTime() - 172800000).toISOString() },
      { id: 'cash-4', amount: 125000, note: 'Pembelian susu dan sirup', by: 'Rani Putri', created_at: new Date(today.getTime() - 259200000).toISOString() },
      { id: 'cash-5', amount: 50000, note: 'Parkir dan transportasi', by: 'Dimas Saputra', created_at: new Date(today.getTime() - 345600000).toISOString() },
      { id: 'cash-6', amount: 300000, note: 'Setoran kas operasional', by: 'General Manager Demo', created_at: new Date(today.getTime() - 432000000).toISOString() },
      { id: 'cash-7', amount: 90000, note: 'Kebutuhan kebersihan', by: 'Rani Putri', created_at: new Date(today.getTime() - 518400000).toISOString() },
      ...Array.from({ length: 16 }, (_, index) => ({
        id: `cash-old-${index + 1}`,
        amount: [50000, 100000, 150000, 200000, 250000][index % 5],
        note: ['Pembelian operasional', 'Setor kas', 'Uang kembalian', 'Bahan baku', 'Kebutuhan toko'][index % 5],
        by: ['Rani Putri', 'Dimas Saputra', 'General Manager Demo'][index % 3],
        created_at: new Date(today.getTime() - (index + 7) * 86400000).toISOString(),
      })),
    ],
    users: [
      { id: 'user-1', full_name: 'Nadia Prameswari', username: 'nadia.barista', role: 'BARISTA', status: 'PENDING', registered_at: new Date(today.getTime() - 86400000 * 2).toISOString() },
      { id: 'user-4', full_name: 'Rafi Hidayat', username: 'rafi.hidji', role: 'BARISTA', status: 'PENDING', registered_at: new Date(today.getTime() - 86400000).toISOString() },
      { id: 'user-2', full_name: 'Rani Putri', username: 'rani.putri', role: 'BARISTA', status: 'ACTIVE', registered_at: new Date(today.getTime() - 86400000 * 28).toISOString(), reviewed_at: new Date(today.getTime() - 86400000 * 25).toISOString() },
      { id: 'user-3', full_name: 'Dimas Saputra', username: 'dimas.s', role: 'BARISTA', status: 'INACTIVE', registered_at: new Date(today.getTime() - 86400000 * 12).toISOString(), reviewed_at: new Date(today.getTime() - 86400000 * 8).toISOString() },
      { id: 'user-5', full_name: 'Tika Rahma', username: 'barista.tika', role: 'BARISTA', status: 'REJECTED', registered_at: new Date(today.getTime() - 86400000 * 22).toISOString(), reviewed_at: new Date(today.getTime() - 86400000 * 20).toISOString() },
    ],
    historySeeded: true,
  }
}

function readData() {
  const stored = localStorage.getItem(STORAGE_KEY)
  if (!stored) {
    const data = initialData()
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data))
    return data
  }
  try {
    const data = JSON.parse(stored)
    if (!data || !Array.isArray(data.menus) || !Array.isArray(data.withdrawals) || !Array.isArray(data.users)) {
      throw new Error('Data demo lokal tidak valid.')
    }
    let changed = false
    if (!Array.isArray(data.sales) || (!data.salesSeeded && data.sales.length === 0)) {
      data.sales = initialData().sales
      data.salesSeeded = true
      changed = true
    }
    if (!data.historySeeded) {
      const currentIds = new Set(data.withdrawals.map((entry) => entry.id))
      const history = Array.from({ length: 16 }, (_, index) => ({
        id: `cash-old-${index + 1}`,
        amount: [50000, 100000, 150000, 200000, 250000][index % 5],
        note: ['Pembelian operasional', 'Setor kas', 'Uang kembalian', 'Bahan baku', 'Kebutuhan toko'][index % 5],
        by: ['Rani Putri', 'Dimas Saputra', 'General Manager Demo'][index % 3],
        created_at: new Date(today.getTime() - (index + 7) * 86400000).toISOString(),
      })).filter((entry) => !currentIds.has(entry.id))
      data.withdrawals.push(...history)
      data.historySeeded = true
      changed = true
    }
    if (changed) {
      writeData(data)
    }
    return data
  } catch (error) {
    console.error('Data demo GM tidak dapat dibaca.', error)
    throw new Error('Data demo lokal rusak. Hapus hidji-gm-demo-data untuk memulai ulang.', { cause: error })
  }
}

function writeData(data) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data))
}

export async function mockApiRequest(endpoint, options = {}) {
  const method = (options.method || 'GET').toUpperCase()
  const [path, search = ''] = endpoint.split('?')
  const data = readData()
  const body = options.body || {}

  if (path === '/sales' && method === 'GET') {
    return {
      data: data.sales.map((sale) => ({
        ...sale, status: 'succeeded', created_at: sale.sold_at, total: sale.amount,
      })),
      next_cursor: null,
    }
  }

  if (path === '/sales' && method === 'POST') {
    const requestId = body.client_request_id || `sale-${Date.now()}`
    const existingSale = data.sales.find((sale) => sale.client_request_id === requestId)
    if (existingSale) return { sale: existingSale, duplicate: true }

    const amount = Number(body.mock_amount)
    if (!Number.isFinite(amount) || amount <= 0) throw new Error('Nominal penjualan tidak valid.')
    const paymentMethod = String(body.payment_method || '').toLowerCase()
    if (!['cash', 'qris'].includes(paymentMethod)) throw new Error('Metode pembayaran tidak valid.')

    const sale = {
      id: requestId,
      client_request_id: requestId,
      sold_at: body.sold_at || new Date().toISOString(),
      payment_method: paymentMethod,
      amount,
      items: Array.isArray(body.items) ? body.items : [],
    }
    data.sales.unshift(sale)
    data.salesToday = Number(data.salesToday || 0) + amount
    data.transactionCount = Number(data.transactionCount || 0) + 1
    if (paymentMethod === 'cash') {
      data.salesCash = Number(data.salesCash || 0) + amount
      data.cashInToday = Number(data.cashInToday || 0) + amount
      data.cashBalance = Number(data.cashBalance || 0) + amount
    } else {
      data.salesQr = Number(data.salesQr || 0) + amount
    }
    writeData(data)
    return { sale }
  }

  if (path === '/dashboard/summary' && method === 'GET') {
    const forecast = Array.isArray(data.forecast) ? data.forecast : null
    return {
      summary: {
        sales_today: data.salesToday,
        cash_balance: data.cashBalance,
        transaction_count: data.transactionCount,
        projected_sales: (forecast || []).filter((item) => item.status === 'forecast').reduce((sum, item) => sum + item.amount, 0),
        cash_in_today: data.cashInToday,
        sales_cash: data.salesCash,
        sales_qr: data.salesQr,
        stock_status: data.stockStatus,
        critical_materials: data.criticalMaterials,
        cash_withdrawn_today: data.withdrawals.filter((item) => item.created_at.slice(0, 10) === dayOffset(0)).reduce((sum, item) => sum + item.amount, 0),
      },
      forecast,
      recent_sales: (data.sales || []).slice(0, 8),
      top_menus: data.menus.slice(0, 4).map((menu, index) => ({ name: menu.name, units_sold: [32, 27, 21, 14][index] || 10, revenue: menu.price * ([32, 27, 21, 14][index] || 10) })),
      recent_withdrawals: data.withdrawals.slice(0, 5),
    }
  }
  if (path === '/menus' && method === 'GET') return { menus: data.menus, materials: data.materials }
  if (path === '/menus' && method === 'POST') {
    const existingIndex = data.menus.findIndex((menu) => menu.id === body.id)
    const menu = { ...body, id: body.id || `menu-${Date.now()}`, active: body.active ?? true }
    if (existingIndex >= 0) data.menus[existingIndex] = menu
    else data.menus.unshift(menu)
    writeData(data)
    return { menu }
  }
  if (path === '/cash/withdrawals' && method === 'GET') {
    const cursor = new URLSearchParams(search).get('cursor')
    const start = cursor ? Number(cursor) : 0
    const rows = data.withdrawals.slice(start, start + 20)
    const next = start + rows.length
    return {
      withdrawals: rows,
      next_cursor: next < data.withdrawals.length ? String(next) : null,
      cash_balance: data.cashBalance,
      cash_in_today: data.cashInToday,
    }
  }
  if (path === '/cash/withdrawals' && method === 'POST') {
    const { amount, client_request_id } = body
    if (!Number.isInteger(amount) || amount <= 0 || !client_request_id) {
      throw new Error('Data penarikan kas tidak valid.')
    }
    const existing = data.withdrawals.find((entry) => entry.client_request_id === client_request_id)
    if (existing) {
      if (existing.amount === amount) return existing
      const error = new Error('ID penarikan sudah dipakai untuk nominal berbeda.')
      error.status = 409
      throw error
    }
    if (amount > data.cashBalance) {
      const error = new Error('Saldo laci kas tidak mencukupi untuk penarikan ini')
      error.status = 422
      error.code = 'CASH_BALANCE_INSUFFICIENT'
      error.available = data.cashBalance
      throw error
    }
    const withdrawal = {
      id: `cash-${Date.now()}`,
      amount,
      client_request_id,
      by: 'General Manager Demo',
      created_at: new Date().toISOString(),
    }
    data.cashBalance -= amount
    data.withdrawals.unshift(withdrawal)
    writeData(data)
    return { withdrawal, cash_balance: data.cashBalance }
  }
  if (path === '/stock-movements' && method === 'GET') {
    return {
      movements: [
        {
          id: 'MOV-001',
          created_at: new Date(today.getTime() - 1800000).toISOString(),
          material_name: 'Susu UHT',
          material_code: 'KOP03',
          type: 'usage',
          delta: -150,
          unit: 'ml',
          stock_after: 1500,
          actor_username: 'barista-dimas',
          note: 'Pesanan A-0141 · Kopi Susu Aren R',
        },
        {
          id: 'MOV-002',
          created_at: new Date(today.getTime() - 1800000).toISOString(),
          material_name: 'Biji kopi arabika',
          material_code: 'KOP01',
          type: 'usage',
          delta: -18,
          unit: 'gram',
          stock_after: 2400,
          actor_username: 'barista-dimas',
          note: 'Pesanan A-0141 · Kopi Susu Aren R',
        },
        {
          id: 'MOV-003',
          created_at: new Date(today.getTime() - 7200000).toISOString(),
          material_name: 'Matcha latte blend',
          material_code: 'MAT01',
          type: 'stock_in',
          delta: 500,
          unit: 'gram',
          stock_after: 680,
          actor_username: 'gm.hidji',
          note: 'Penerimaan barang pagi',
        },
        {
          id: 'MOV-004',
          created_at: new Date(today.getTime() - 86400000).toISOString(),
          material_name: 'Cup Reguler',
          material_code: 'BAR14',
          type: 'adjustment',
          delta: -12,
          unit: 'pcs',
          stock_after: 0,
          actor_username: 'barista-dimas',
          note: 'Closing shift malam · cup penyok',
        },
      ],
    }
  }
  if (path === '/users' && method === 'GET') return { users: data.users }
  const userMatch = path.match(/^\/users\/([^/]+)$/)
  if (userMatch && method === 'PATCH') {
    const user = data.users.find((item) => item.id === userMatch[1])
    if (!user) throw new Error('Pengguna tidak ditemukan.')
    Object.assign(user, body)
    writeData(data)
    return { user }
  }

  return null
}
