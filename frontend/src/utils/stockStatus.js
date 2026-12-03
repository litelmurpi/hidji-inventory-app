export const STOCK_STATUS_CONFIG = {
  aman: {
    key: 'aman',
    label: 'Aman',
    badgeClass: 'bg-[#4A7C59]/15 text-[#4A7C59] border border-[#4A7C59]/30',
    dotClass: 'bg-[#4A7C59]',
  },
  menipis: {
    key: 'menipis',
    label: 'Menipis',
    badgeClass: 'bg-amber-100 text-amber-800 border border-amber-200',
    dotClass: 'bg-amber-500',
  },
  habis: {
    key: 'habis',
    label: 'Habis',
    badgeClass: 'bg-rose-100 text-rose-800 border border-rose-200',
    dotClass: 'bg-rose-500',
  },
};

/**
 * Menentukan status stok secara deterministik terhadap reorder point (minimumStock).
 * Contoh (minimum = 4L): 6L -> 'aman', 1.5L -> 'menipis', 0L -> 'habis'.
 */
export function getStockStatus(currentStock, minimumStock) {
  if (currentStock === null || currentStock === undefined || currentStock === '') {
    return 'habis';
  }
  const current = Number(currentStock);
  const minimum = Number(minimumStock);

  if (!Number.isFinite(current) || current <= 0) {
    return 'habis';
  }
  if (Number.isFinite(minimum) && current <= minimum) {
    return 'menipis';
  }
  return 'aman';
}

/**
 * Mengembalikan konfigurasi label & warna badge.
 * Memprioritaskan status dari server bila valid, atau menghitung lokal secara deterministik.
 */
export function getStockStatusMeta(currentStock, minimumStock, serverStatus = null) {
  const normalizedServerStatus = serverStatus?.toLowerCase();
  const statusKey =
    normalizedServerStatus && STOCK_STATUS_CONFIG[normalizedServerStatus]
      ? normalizedServerStatus
      : getStockStatus(currentStock, minimumStock);

  return STOCK_STATUS_CONFIG[statusKey];
}
