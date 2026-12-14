export const currency = (value) => new Intl.NumberFormat('id-ID', {
  style: 'currency',
  currency: 'IDR',
  maximumFractionDigits: 0,
}).format(Number(value) || 0)

export const dateLabel = (value, options = { day: 'numeric', month: 'short' }) => {
  const date = value ? new Date(value) : null
  return date && !Number.isNaN(date.getTime())
    ? new Intl.DateTimeFormat('id-ID', options).format(date)
    : '—'
}

export const fieldClass = 'min-h-7 w-full rounded-md border border-input bg-card px-2 py-1 text-[9px] text-foreground outline-none focus-visible:ring-2 focus-visible:ring-brand'
