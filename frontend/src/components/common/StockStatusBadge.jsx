import { getStockStatusMeta } from '../../utils/stockStatus';

export default function StockStatusBadge({
  currentStock,
  minimumStock,
  status = null,
}) {
  const meta = getStockStatusMeta(currentStock, minimumStock, status);

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold whitespace-nowrap ${meta.badgeClass}`}
    >
      <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${meta.dotClass}`} />
      {meta.label}
    </span>
  );
}
