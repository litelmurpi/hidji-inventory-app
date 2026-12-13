export const STOCK_STATUS_CONFIG = {
  aman: {
    key: 'aman',
    label: 'Aman',
    badgeClass: 'bg-success-bg text-sage border border-success/30',
    dotClass: 'bg-sage',
  },
  menipis: {
    key: 'menipis',
    label: 'Menipis',
    badgeClass: 'bg-warning-bg text-mocha border border-warning/40',
    dotClass: 'bg-warning-bg0',
  },
  habis: {
    key: 'habis',
    label: 'Habis',
    badgeClass: 'bg-error-bg text-error border border-error/30',
    dotClass: 'bg-error-bg0',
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
