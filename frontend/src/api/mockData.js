export const MOCK_AUTH_SESSIONS = {
  gm: {
    token: 'mock-jwt-gm-hidji-2026',
    user: {
      id: 'USR-GM-01',
      username: 'masyasa',
      name: 'Adyatma (General Manager)',
      role: 'gm',
    },
  },
  barista: {
    token: 'mock-jwt-barista-hidji-2026',
    user: {
      id: 'USR-BAR-01',
      username: 'barista-demo',
      name: 'Barista Hidji',
      role: 'barista',
    },
  },
};

export const MOCK_INITIAL_ACCOUNTS = [
  {
    id: '00000000-0000-4000-8000-000000000001',
    username: 'masyasa',
    name: 'Adyatma (General Manager)',
    role: 'gm',
    status: 'approved',
    reviewedAt: '2026-11-20T08:00:00+07:00',
  },
  {
    id: '00000000-0000-4000-8000-000000000002',
    username: 'barista-demo',
    name: 'Barista Hidji',
    role: 'barista',
    status: 'approved',
    reviewedAt: '2026-11-20T08:05:00+07:00',
  },
  {
    id: '00000000-0000-4000-8000-000000000003',
    username: 'rina.barista',
    name: 'rina.barista',
    role: 'barista',
    status: 'pending',
    reviewedAt: null,
  },
  {
    id: '00000000-0000-4000-8000-000000000004',
    username: 'dimas.shift2',
    name: 'dimas.shift2',
    role: 'barista',
    status: 'pending',
    reviewedAt: null,
  },
];

export const MOCK_MATERIALS = [
  {
    id: 'KOP03',
    name: 'Susu UHT',
    category: 'Dairy',
    current_stock: 1.5,
    minimum_stock: 3,
    unit: 'liter',
    status: 'menipis',
    supplier_id: 'SUPP-01',
    supplier_name: 'Supplier Susu Diamond',
    updated_at: '2026-11-23T16:45:00+07:00',
  },
  {
    id: 'KOP15',
    name: 'Sirup Karamel',
    category: 'Sirup',
    current_stock: 0.125,
    minimum_stock: 0.5,
    unit: 'botol',
    status: 'menipis',
    supplier_id: 'SUPP-02',
    supplier_name: 'Supplier Bahan Kopi Jogja',
    updated_at: '2026-11-23T16:45:00+07:00',
  },
  {
    id: 'BAR15',
    name: 'Cup Regular 12oz',
    category: 'Kemasan',
    current_stock: 0,
    minimum_stock: 30,
    unit: 'pcs',
    status: 'habis',
    supplier_id: 'SUPP-04',
    supplier_name: 'Supplier Packaging Jogja',
    updated_at: '2026-11-23T16:45:00+07:00',
  },
  {
    id: 'KOP01',
    name: 'Biji Kopi Espresso',
    category: 'Kopi',
    current_stock: 350,
    minimum_stock: 250,
    unit: 'gram',
    status: 'aman',
    supplier_id: 'SUPP-02',
    supplier_name: 'Supplier Bahan Kopi Jogja',
    updated_at: '2026-11-23T16:45:00+07:00',
  },
  {
    id: 'MAT01',
    name: 'Bubuk Matcha',
    category: 'Matcha',
    current_stock: 120,
    minimum_stock: 100,
    unit: 'gram',
    status: 'aman',
    supplier_id: 'SUPP-03',
    supplier_name: 'Supplier Matcha Nusantara',
    updated_at: '2026-11-23T16:45:00+07:00',
  },
];

export const MOCK_FORECAST = {
  status: 'success',
  target_date: '2026-11-24',
  model_version: 'ridge-regression-v1.0',
  predictions: [
    {
      material_id: 'KOP03',
      name: 'Susu UHT',
      forecast_next_day: 4.5,
      unit: 'liter',
      baseline_ma7: 4.46,
      history: [
        { date: '2026-11-18', used_qty: 4.0 },
        { date: '2026-11-19', used_qty: 4.5 },
        { date: '2026-11-20', used_qty: 5.0 },
        { date: '2026-11-21', used_qty: 4.2 },
        { date: '2026-11-23', used_qty: 4.6 },
      ],
    },
    {
      material_id: 'KOP15',
      name: 'Sirup Karamel',
      forecast_next_day: 0.25,
      unit: 'botol',
      baseline_ma7: 0.22,
      history: [
        { date: '2026-11-18', used_qty: 0.2 },
        { date: '2026-11-19', used_qty: 0.25 },
        { date: '2026-11-20', used_qty: 0.3 },
        { date: '2026-11-21', used_qty: 0.15 },
        { date: '2026-11-23', used_qty: 0.25 },
      ],
    },
    {
      material_id: 'KOP01',
      name: 'Biji Kopi Espresso',
      forecast_next_day: 180,
      unit: 'gram',
      baseline_ma7: 175,
      history: [
        { date: '2026-11-18', used_qty: 165 },
        { date: '2026-11-19', used_qty: 180 },
        { date: '2026-11-20', used_qty: 195 },
        { date: '2026-11-21', used_qty: 160 },
        { date: '2026-11-23', used_qty: 178 },
      ],
    },
    {
      material_id: 'MAT01',
      name: 'Bubuk Matcha',
      forecast_next_day: 48,
      unit: 'gram',
      baseline_ma7: 45,
      history: [
        { date: '2026-11-18', used_qty: 42 },
        { date: '2026-11-19', used_qty: 45 },
        { date: '2026-11-20', used_qty: 52 },
        { date: '2026-11-21', used_qty: 40 },
        { date: '2026-11-23', used_qty: 46 },
      ],
    },
  ],
};

export const MOCK_RESTOCK_RECOMMENDATIONS = {
  status: 'success',
  summary:
    'Terdapat 2 bahan di bawah batas minimum: Susu UHT (sisa 1,5 liter) dan Sirup Karamel (sisa 0,125 botol), serta 1 kemasan habis (Cup Regular 12oz). Prioritaskan pemesanan sebelum operasional besok pagi.',
  items: [
    {
      id: 'KOP03',
      name: 'Susu UHT',
      stock_status: 'menipis',
      recommended_qty: 6,
      unit: 'liter',
      supplier_id: 'SUPP-01',
      supplier_name: 'Supplier Susu Diamond',
      supplier_phone: '6281234567890',
      affected_menus: ['Cafe Latte Ice', 'Matcha Latte', 'Aren Latte'],
      reason:
        'Sisa 1,5 liter di bawah batas minimum 3 liter dengan proyeksi pemakaian besok 4,5 liter.',
    },
    {
      id: 'KOP15',
      name: 'Sirup Karamel',
      stock_status: 'menipis',
      recommended_qty: 1,
      unit: 'botol',
      supplier_id: 'SUPP-02',
      supplier_name: 'Supplier Bahan Kopi Jogja',
      supplier_phone: '6281987654321',
      affected_menus: ['Caramel Macchiato', 'Flavour Latte'],
      reason: 'Sisa 0,125 botol di bawah batas minimum 0,5 botol.',
    },
    {
      id: 'BAR15',
      name: 'Cup Regular 12oz',
      stock_status: 'habis',
      recommended_qty: 100,
      unit: 'pcs',
      supplier_id: 'SUPP-04',
      supplier_name: 'Supplier Packaging Jogja',
      supplier_phone: '6281122334455',
      affected_menus: ['Semua Menu Ukuran Reguler'],
      reason: 'Stok habis (0 pcs), di bawah batas minimum 30 pcs.',
    },
  ],
  drafts: [
    {
      supplier_id: 'SUPP-01',
      supplier_name: 'Supplier Susu Diamond',
      phone: '6281234567890',
      message:
        'Halo Supplier Susu Diamond, kami dari Hidji Coffee & Matcha (Farmasi UGM) ingin memesan Susu UHT sebanyak 6 liter untuk pengiriman besok pagi. Mohon konfirmasi ketersediaan stoknya. Terima kasih!',
      wa_link:
        'https://wa.me/6281234567890?text=Halo%20Supplier%20Susu%20Diamond%2C%20kami%20dari%20Hidji%20Coffee%20%26%20Matcha%20(Farmasi%20UGM)%20ingin%20memesan%20Susu%20UHT%20sebanyak%206%20liter%20untuk%20pengiriman%20besok%20pagi.%20Mohon%20konfirmasi%20ketersediaan%20stoknya.%20Terima%20kasih!',
    },
    {
      supplier_id: 'SUPP-02',
      supplier_name: 'Supplier Bahan Kopi Jogja',
      phone: '6281987654321',
      message:
        'Halo Supplier Bahan Kopi Jogja, kami dari Hidji Coffee & Matcha (Farmasi UGM) ingin memesan Sirup Karamel sebanyak 1 botol untuk pengiriman besok pagi. Mohon konfirmasi ketersediaan stoknya. Terima kasih!',
      wa_link:
        'https://wa.me/6281987654321?text=Halo%20Supplier%20Bahan%20Kopi%20Jogja%2C%20kami%20dari%20Hidji%20Coffee%20%26%20Matcha%20(Farmasi%20UGM)%20ingin%20memesan%20Sirup%20Karamel%20sebanyak%201%20botol%20untuk%20pengiriman%20besok%20pagi.%20Mohon%20konfirmasi%20ketersediaan%20stoknya.%20Terima%20kasih!',
    },
    {
      supplier_id: 'SUPP-04',
      supplier_name: 'Supplier Packaging Jogja',
      phone: '6281122334455',
      message:
        'Halo Supplier Packaging Jogja, kami dari Hidji Coffee & Matcha (Farmasi UGM) ingin memesan Cup Regular 12oz sebanyak 100 pcs untuk pengiriman besok pagi. Mohon konfirmasi ketersediaan stoknya. Terima kasih!',
      wa_link:
        'https://wa.me/6281122334455?text=Halo%20Supplier%20Packaging%20Jogja%2C%20kami%20dari%20Hidji%20Coffee%20%26%20Matcha%20(Farmasi%20UGM)%20ingin%20memesan%20Cup%20Regular%2012oz%20sebanyak%20100%20pcs%20untuk%20pengiriman%20besok%20pagi.%20Mohon%20konfirmasi%20ketersediaan%20stoknya.%20Terima%20kasih!',
    },
  ],
  fallback_used: false,
  fallback_reason: null,
  model_version: 'gemini-2.5-flash',
};

export function buildMockDashboardSummary({ date } = {}) {
  const amanCount = MOCK_MATERIALS.filter((m) => m.status === 'aman').length;
  const menipisCount = MOCK_MATERIALS.filter((m) => m.status === 'menipis').length;
  const habisCount = MOCK_MATERIALS.filter((m) => m.status === 'habis').length;

  return {
    status: 'success',
    date: date || '2026-11-23',
    kpi: {
      total: MOCK_MATERIALS.length,
      aman: amanCount,
      menipis: menipisCount,
      habis: habisCount,
    },
    critical_materials: MOCK_MATERIALS.filter((m) => m.status !== 'aman'),
    forecast: MOCK_FORECAST,
  };
}

export function buildMockChatReply(queryText = '') {
  const text = String(queryText).toLowerCase();

  if (text.includes('presiden') || text.includes('cuaca') || text.includes('film')) {
    return {
      status: 'success',
      intent: 'di_luar_konteks',
      confidence: 0.98,
      answer:
        'Maaf, saya hanya dapat membantu informasi stok bahan baku, resep menu, dan penyusunan draf pesanan supplier untuk Hidji Coffee & Matcha.',
      sources: [],
      actions: [],
      fallback_used: false,
      model_version: 'tfidf-logreg-v1.0',
    };
  }

  if (text.includes('karamel') || text.includes('resep') || text.includes('menu')) {
    return {
      status: 'success',
      intent: 'tanya_resep_sop',
      confidence: 0.94,
      answer:
        'Sirup Karamel dipakai di menu Caramel Macchiato (M05) dan Flavour Latte (M07). Sisa stok saat ini 0,125 botol (di bawah batas minimum 0,5 botol).',
      sources: ['Master_Bahan:KOP15', 'Menu:M05', 'Menu:M07'],
      actions: [{ type: 'navigate', target: '/gm/restock', label: 'Buka Menu Restock' }],
      fallback_used: false,
      model_version: 'tfidf-logreg-v1.0',
    };
  }

  return {
    status: 'success',
    intent: 'cek_stok',
    confidence: 0.92,
    answer:
      'Saat ini ada 1 bahan habis (Cup Regular 12oz) dan 2 bahan menipis: Susu UHT (1,5 liter) serta Sirup Karamel (0,125 botol).',
    sources: ['Master_Bahan:BAR15', 'Master_Bahan:KOP03', 'Master_Bahan:KOP15'],
    actions: [{ type: 'navigate', target: '/gm/restock', label: 'Lihat Rekomendasi Restock' }],
    fallback_used: false,
    model_version: 'tfidf-logreg-v1.0',
  };
}
