import { AlertCircle, CheckCircle2 } from 'lucide-react'

export function PageHeading({ eyebrow, title, description, action }) {
  return (
    <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-brand">{eyebrow}</p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight sm:text-[2rem]">{title}</h1>
        {description && <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">{description}</p>}
      </div>
      {action}
    </div>
  )
}

export function Panel({ title, subtitle, action, children, className = '' }) {
  return (
    <section className={`rounded-[16px] border border-border bg-card p-4 shadow-sm sm:p-5 ${className}`}>
      {(title || action) && (
        <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
          <div>
            {title && <h2 className="text-base font-semibold text-foreground">{title}</h2>}
            {subtitle && <p className="mt-0.5 text-xs text-muted-foreground">{subtitle}</p>}
          </div>
          {action}
        </div>
      )}
      {children}
    </section>
  )
}

export function Notice({ notice, onDismiss }) {
  if (!notice) return null
  const success = notice.type === 'success'
  return (
    <div
      aria-live="polite"
      className={`mb-4 flex items-start gap-2 rounded-xl border px-3.5 py-3 text-sm ${
        success ? 'border-aman/30 bg-aman-soft text-aman' : 'border-habis/30 bg-habis-soft text-habis'
      }`}
      role={success ? 'status' : 'alert'}
    >
      {success ? <CheckCircle2 aria-hidden="true" className="mt-0.5 size-4 shrink-0" /> : <AlertCircle aria-hidden="true" className="mt-0.5 size-4 shrink-0" />}
      <span className="flex-1">{notice.message}</span>
      {onDismiss && <button aria-label="Tutup notifikasi" className="font-bold" onClick={onDismiss} type="button">×</button>}
    </div>
  )
}

