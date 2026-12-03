import { AlertCircle, CheckCircle2, XCircle } from 'lucide-react';

const CARDS = [
  {
    key: 'aman',
    label: 'Aman',
    description: 'Di atas minimum',
    icon: CheckCircle2,
    cardTone: 'border-[#4A7C59]/30 bg-white hover:border-[#4A7C59]',
    activeTone: 'ring-2 ring-[#4A7C59] border-[#4A7C59] bg-[#4A7C59]/5',
    iconTone: 'bg-[#4A7C59]/15 text-[#4A7C59]',
    valueTone: 'text-[#4A7C59]',
  },
  {
    key: 'menipis',
    label: 'Menipis',
    description: 'Perlu restock',
    icon: AlertCircle,
    cardTone: 'border-amber-200 bg-white hover:border-amber-400',
    activeTone: 'ring-2 ring-amber-500 border-amber-500 bg-amber-50/70',
    iconTone: 'bg-amber-100 text-amber-700',
    valueTone: 'text-amber-700',
  },
  {
    key: 'habis',
    label: 'Habis',
    description: 'Stok kosong',
    icon: XCircle,
    cardTone: 'border-rose-200 bg-white hover:border-rose-400',
    activeTone: 'ring-2 ring-rose-500 border-rose-500 bg-rose-50/70',
    iconTone: 'bg-rose-100 text-rose-700',
    valueTone: 'text-rose-700',
  },
];

export default function KpiSummaryCards({
  kpi = { aman: 0, menipis: 0, habis: 0 },
  isLoading = false,
  activeStatus = 'all',
  onSelectStatus,
}) {
  if (isLoading) {
    return (
      <div className="grid grid-cols-3 gap-2.5 sm:gap-4">
        {[1, 2, 3].map((idx) => (
          <div
            key={idx}
            className="h-24 rounded-2xl border border-[#E7E2DC] bg-white p-3.5 animate-pulse"
          >
            <div className="h-3 w-12 bg-[#E7E2DC] rounded mb-3" />
            <div className="h-6 w-8 bg-[#E7E2DC] rounded" />
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-3 gap-2.5 sm:gap-4">
      {CARDS.map((card) => {
        const Icon = card.icon;
        const count = kpi?.[card.key] ?? 0;
        const isActive = activeStatus === card.key;

        return (
          <button
            key={card.key}
            type="button"
            onClick={() =>
              onSelectStatus?.(isActive ? 'all' : card.key)
            }
            className={`min-w-0 text-left rounded-2xl border p-3 sm:p-4 transition-all cursor-pointer ${
              isActive ? card.activeTone : card.cardTone
            }`}
          >
            <div className="flex items-center justify-between gap-1.5">
              <span className="text-xs sm:text-sm font-semibold text-[#291D1A] truncate">
                {card.label}
              </span>
              <span
                className={`w-7 h-7 sm:w-8 sm:h-8 rounded-xl flex items-center justify-center shrink-0 ${card.iconTone}`}
              >
                <Icon className="w-4 h-4" aria-hidden="true" />
              </span>
            </div>
            <p className={`text-xl sm:text-2xl font-bold mt-2 ${card.valueTone}`}>
              {count}
            </p>
            <p className="text-[11px] sm:text-xs text-[#6E625E] truncate mt-0.5">
              {card.description}
            </p>
          </button>
        );
      })}
    </div>
  );
}
