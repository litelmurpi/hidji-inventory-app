import * as React from 'react';
import { ArrowDownRight, ArrowUpRight } from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip as RTooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { cn } from '@/lib/utils';
import { formatQty } from '@/utils/dateFormat';

/* Layro System · ChartCard — di-port ke JSX untuk Hidji.
   Token shadcn (--card, --chart-1 …) dipetakan ke design system Hidji di src/index.css.

   Aturan agar grafik terbaca, bukan sekadar dekorasi:
     · warna mengikuti seri dengan urutan tetap (--chart-1 … --chart-5), bukan peringkat
     · satu sumbu-y; dua ukuran berbeda skala = dua grafik
     · garis 2px, batang maks. 24px dengan ujung membulat 4px, isian area tipis
     · teks tidak memakai warna seri — swatch di sebelahnya yang membawa identitas
     · ≥ 2 seri punya legenda; tiap grafik punya tooltip + tabel tersembunyi untuk
       pembaca layar, jadi tidak ada informasi yang hanya bergantung pada warna/hover

   Komponen: ChartCard · AreaTrend · BarCompare · DonutBreakdown · Sparkline · KpiCard

   Bentuk Series: { key: string, label: string, slot?: 1|2|3|4|5, color?: string }
*/

const SQUIRCLE = '[corner-shape:squircle]';

const color = (s, i) => s?.color ?? `var(--chart-${s?.slot ?? (i % 5) + 1})`;
const AXIS = { fill: 'var(--muted-foreground)', fontSize: 11 };
const defaultFormat = (v) => formatQty(v) ?? '-';

/* ---------------------------------------------------------------- card -- */

export function ChartCard({ title, subtitle, actions, className, children, ...rest }) {
  return (
    <figure
      className={cn(
        'm-0 grid min-w-0 gap-4 rounded-lg bg-card p-4 sm:p-5 text-card-foreground shadow-sm ring-1 ring-border',
        SQUIRCLE,
        className
      )}
      {...rest}
    >
      <figcaption className="flex flex-wrap items-start justify-between gap-3">
        <div className="grid min-w-0 gap-0.5">
          <span className="text-base font-semibold text-ink">{title}</span>
          {subtitle && <span className="text-xs text-muted-foreground">{subtitle}</span>}
        </div>
        {actions}
      </figcaption>
      {children}
    </figure>
  );
}

/* ------------------------------------------------------------ helpers -- */

function Legend({ series, dashedKeys = [] }) {
  if (series.length < 2) return null;
  return (
    <ul className="flex flex-wrap gap-x-4 gap-y-1.5" aria-hidden>
      {series.map((s, i) => (
        <li key={s.key} className="flex items-center gap-1.5 text-xs text-muted-foreground">
          {dashedKeys.includes(s.key) ? (
            <span className="w-3 border-t-2 border-dashed" style={{ borderColor: color(s, i) }} />
          ) : (
            <span className="h-2 w-2 rounded-[3px]" style={{ background: color(s, i) }} />
          )}
          {s.label}
        </li>
      ))}
    </ul>
  );
}

function ChartTooltip({ active, payload, label, series, format, labelFormat }) {
  if (!active || !payload?.length) return null;
  const rows = payload.filter((p) => p.value !== null && p.value !== undefined);
  if (!rows.length) return null;
  return (
    <div className="min-w-[140px] rounded-md bg-popover px-3 py-2 text-xs text-popover-foreground shadow-lg">
      {label !== undefined && (
        <p className="mb-1.5 font-semibold">{labelFormat ? labelFormat(String(label)) : label}</p>
      )}
      <ul className="grid gap-1">
        {rows.map((p) => {
          const i = series.findIndex((s) => s.key === p.dataKey);
          const s = series[i] ?? {
            key: String(p.dataKey ?? p.name),
            label: String(p.name),
            color: p.payload?.fill,
          };
          return (
            <li key={s.key} className="flex items-center justify-between gap-4">
              <span className="flex items-center gap-1.5 opacity-80">
                <span
                  className="h-2 w-2 rounded-[3px]"
                  style={{ background: color(s, Math.max(i, 0)) }}
                />
                {s.label}
              </span>
              <span className="font-semibold tabular-nums">{format(Number(p.value))}</span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function DataTableFallback({ caption, data, xKey, xLabel, xFormat, series, format }) {
  return (
    <div className="sr-only">
      <table>
        <caption>{caption}</caption>
        <thead>
          <tr>
            <th scope="col">{xLabel ?? xKey}</th>
            {series.map((s) => (
              <th key={s.key} scope="col">
                {s.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.map((row, i) => (
            <tr key={i}>
              <th scope="row">{xFormat ? xFormat(String(row[xKey])) : String(row[xKey])}</th>
              {series.map((s) => (
                <td key={s.key}>
                  {row[s.key] === null || row[s.key] === undefined ? '-' : format(Number(row[s.key]))}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/* ---------------------------------------------------------- area trend -- */

/**
 * Tren berbentuk area.
 * Props: data, xKey, series, format, xFormat, height, description (wajib, aksesibilitas),
 * stacked, dashedKeys (seri yang digambar putus-putus, mis. proyeksi), xLabel, className.
 */
export function AreaTrend({
  data,
  xKey,
  xLabel,
  series,
  format = defaultFormat,
  xFormat,
  height = 220,
  description,
  stacked = false,
  dashedKeys = [],
  className,
}) {
  const id = React.useId().replace(/:/g, '');
  return (
    <div className={cn('grid min-w-0 gap-3', className)}>
      <Legend series={series} dashedKeys={dashedKeys} />
      <div role="img" aria-label={description} style={{ height }}>
        <div aria-hidden className="h-full w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data} margin={{ top: 6, right: 6, bottom: 0, left: 0 }}>
              <defs>
                {series.map((s, i) => (
                  <linearGradient key={s.key} id={`${id}-${s.key}`} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={color(s, i)} stopOpacity={0.14} />
                    <stop offset="100%" stopColor={color(s, i)} stopOpacity={0.02} />
                  </linearGradient>
                ))}
              </defs>
              <CartesianGrid vertical={false} stroke="var(--border)" />
              <XAxis
                dataKey={xKey}
                tickLine={false}
                axisLine={false}
                tick={AXIS}
                tickMargin={8}
                tickFormatter={xFormat}
                minTickGap={16}
              />
              <YAxis
                tickLine={false}
                axisLine={false}
                tick={AXIS}
                tickFormatter={format}
                width={44}
              />
              <RTooltip
                cursor={{ stroke: 'var(--muted-foreground)', strokeWidth: 1 }}
                content={<ChartTooltip series={series} format={format} labelFormat={xFormat} />}
              />
              {series.map((s, i) => (
                <Area
                  key={s.key}
                  type="monotone"
                  dataKey={s.key}
                  name={s.label}
                  stackId={stacked ? 'a' : undefined}
                  stroke={color(s, i)}
                  strokeWidth={2}
                  strokeDasharray={dashedKeys.includes(s.key) ? '5 4' : undefined}
                  fill={`url(#${id}-${s.key})`}
                  dot={dashedKeys.includes(s.key) ? { r: 3, fill: color(s, i), strokeWidth: 0 } : false}
                  activeDot={{ r: 4, strokeWidth: 2, stroke: 'var(--card)', fill: color(s, i) }}
                  connectNulls={false}
                  isAnimationActive={false}
                />
              ))}
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>
      <DataTableFallback
        caption={description}
        data={data}
        xKey={xKey}
        xLabel={xLabel}
        xFormat={xFormat}
        series={series}
        format={format}
      />
    </div>
  );
}

/* --------------------------------------------------------- bar compare -- */

/**
 * Perbandingan batang.
 * Tambahan Hidji: referenceY + referenceLabel (garis acuan putus-putus),
 * getBarColor(row) (warna per batang, mis. per status), onBarClick(row), activeX.
 */
export function BarCompare({
  data,
  xKey,
  xLabel,
  series,
  format = defaultFormat,
  xFormat,
  height = 220,
  description,
  stacked = false,
  referenceY,
  referenceLabel,
  getBarColor,
  onBarClick,
  activeX,
  className,
}) {
  return (
    <div className={cn('grid min-w-0 gap-3', className)}>
      <Legend series={series} />
      <div role="img" aria-label={description} style={{ height }}>
        <div aria-hidden className="h-full w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={data}
              margin={{ top: 16, right: 6, bottom: 0, left: 0 }}
              barGap={2}
              barCategoryGap="28%"
            >
              <CartesianGrid vertical={false} stroke="var(--border)" />
              <XAxis
                dataKey={xKey}
                tickLine={false}
                axisLine={false}
                tick={AXIS}
                tickMargin={8}
                tickFormatter={xFormat}
                interval={0}
              />
              <YAxis
                tickLine={false}
                axisLine={false}
                tick={AXIS}
                tickFormatter={format}
                width={44}
              />
              <RTooltip
                cursor={{ fill: 'var(--accent)', opacity: 0.6 }}
                content={<ChartTooltip series={series} format={format} labelFormat={xFormat} />}
              />
              {referenceY !== undefined && (
                <ReferenceLine
                  y={referenceY}
                  stroke="var(--text-primary)"
                  strokeDasharray="4 4"
                  strokeWidth={1.5}
                  label={
                    referenceLabel
                      ? {
                          value: referenceLabel,
                          position: 'insideTopRight',
                          fill: 'var(--text-primary)',
                          fontSize: 11,
                          fontWeight: 600,
                        }
                      : undefined
                  }
                />
              )}
              {series.map((s, i) => (
                <Bar
                  key={s.key}
                  dataKey={s.key}
                  name={s.label}
                  stackId={stacked ? 'a' : undefined}
                  fill={color(s, i)}
                  maxBarSize={24}
                  radius={stacked && i < series.length - 1 ? 0 : [4, 4, 0, 0]}
                  stroke={stacked ? 'var(--card)' : undefined}
                  strokeWidth={stacked ? 2 : 0}
                  isAnimationActive={false}
                  cursor={onBarClick ? 'pointer' : undefined}
                  onClick={
                    onBarClick
                      ? (entry, index) => onBarClick(data[index] ?? entry?.payload)
                      : undefined
                  }
                >
                  {(getBarColor || activeX !== undefined) &&
                    data.map((row) => (
                      <Cell
                        key={String(row[xKey])}
                        fill={getBarColor ? getBarColor(row) : color(s, i)}
                        fillOpacity={
                          activeX === undefined || activeX === null || row[xKey] === activeX ? 1 : 0.35
                        }
                      />
                    ))}
                </Bar>
              ))}
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
      <DataTableFallback
        caption={description}
        data={data}
        xKey={xKey}
        xLabel={xLabel}
        xFormat={xFormat}
        series={series}
        format={format}
      />
    </div>
  );
}

/* ------------------------------------------------------ donut breakdown -- */

/**
 * Donat komposisi. Slice: { label, value, slot?, color?, icon? }.
 * Tambahan Hidji: onSelect(label) + activeLabel → irisan & baris legenda bisa diklik.
 */
export function DonutBreakdown({
  data,
  format = defaultFormat,
  centerLabel = 'Total',
  description,
  size = 176,
  onSelect,
  activeLabel,
  className,
}) {
  const total = data.reduce((n, d) => n + d.value, 0);
  const series = data.map((d, i) => ({
    key: d.label,
    label: d.label,
    slot: d.slot ?? (i % 5) + 1,
    color: d.color,
  }));
  const isDimmed = (label) => Boolean(activeLabel) && activeLabel !== label;

  return (
    <div className={cn('flex flex-wrap items-center gap-6', className)}>
      <div
        role="img"
        aria-label={description}
        className="relative mx-auto shrink-0 sm:mx-0"
        style={{ width: size, height: size }}
      >
        <div aria-hidden className="h-full w-full">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={data}
                dataKey="value"
                nameKey="label"
                innerRadius="68%"
                outerRadius="100%"
                stroke="var(--card)"
                strokeWidth={2}
                startAngle={90}
                endAngle={-270}
                rootTabIndex={-1}
                isAnimationActive={false}
                cursor={onSelect ? 'pointer' : undefined}
                onClick={onSelect ? (_, index) => onSelect(data[index]?.label) : undefined}
              >
                {data.map((d, i) => (
                  <Cell
                    key={d.label}
                    fill={color(series[i], i)}
                    fillOpacity={isDimmed(d.label) ? 0.3 : 1}
                  />
                ))}
              </Pie>
              <RTooltip content={<ChartTooltip series={series} format={format} />} />
            </PieChart>
          </ResponsiveContainer>
        </div>
        <div className="pointer-events-none absolute inset-0 grid place-content-center text-center">
          <span className="text-[11px] text-muted-foreground">{centerLabel}</span>
          <span className="text-xl font-semibold tabular-nums text-ink">{format(total)}</span>
        </div>
      </div>
      <ul className="grid min-w-[180px] max-w-[340px] flex-1 gap-1.5">
        {data.map((d, i) => {
          const Icon = d.icon;
          const content = (
            <>
              <span className="flex items-center gap-2 text-muted-foreground">
                <span
                  className="h-2.5 w-2.5 shrink-0 rounded-[3px]"
                  style={{ background: color(series[i], i) }}
                />
                {Icon && <Icon className="h-3.5 w-3.5" aria-hidden />}
                <span className="text-ink">{d.label}</span>
              </span>
              <span className="tabular-nums">
                <span className="font-semibold text-ink">{format(d.value)}</span>
                <span className="ml-2 text-muted-foreground">
                  {total ? Math.round((d.value / total) * 100) : 0}%
                </span>
              </span>
            </>
          );
          return (
            <li key={d.label}>
              {onSelect ? (
                <button
                  type="button"
                  onClick={() => onSelect(d.label)}
                  aria-pressed={activeLabel === d.label}
                  className={cn(
                    'flex min-h-[40px] w-full items-center justify-between gap-4 rounded-md px-2 text-sm transition-colors hover:bg-surface-warm cursor-pointer',
                    activeLabel === d.label && 'bg-surface-warm ring-1 ring-line-strong',
                    isDimmed(d.label) && 'opacity-60'
                  )}
                >
                  {content}
                </button>
              ) : (
                <div className="flex items-center justify-between gap-4 px-2 text-sm">{content}</div>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/* --------------------------------------------------- sparkline and KPI -- */

export function Sparkline({ data, slot = 1, color: lineColor, height = 36, className }) {
  const rows = data.map((v, i) => ({ i, v }));
  return (
    <div aria-hidden className={className} style={{ height }}>
      <div aria-hidden className="h-full w-full">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={rows} margin={{ top: 4, right: 4, bottom: 4, left: 4 }}>
            <Line
              type="monotone"
              dataKey="v"
              stroke={lineColor ?? `var(--chart-${slot})`}
              strokeWidth={2}
              dot={false}
              isAnimationActive={false}
              strokeLinecap="round"
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

const TONES = {
  success: {
    icon: 'bg-success-bg text-success',
    value: 'text-success',
    active: 'ring-2 ring-success bg-success-bg/60',
  },
  warning: {
    icon: 'bg-warning-bg text-warning',
    value: 'text-mocha',
    active: 'ring-2 ring-warning bg-warning-bg/70',
  },
  error: {
    icon: 'bg-error-bg text-error',
    value: 'text-error',
    active: 'ring-2 ring-error bg-error-bg/60',
  },
  neutral: {
    icon: 'bg-surface-warm text-espresso',
    value: 'text-ink',
    active: 'ring-2 ring-espresso bg-surface-warm',
  },
};

/**
 * Kartu KPI.
 * delta: perubahan sebagai pecahan (0.124 = +12,4%). good: 'up' | 'down' (naik itu baik/buruk).
 * Tambahan Hidji: icon, tone ('success'|'warning'|'error'|'neutral'), hint (teks kecil),
 * onClick + active → dirender sebagai <button aria-pressed> (dipakai sebagai filter).
 */
export function KpiCard({
  label,
  value,
  delta,
  good = 'up',
  period,
  trend,
  trendColor,
  icon: Icon,
  tone = 'neutral',
  hint,
  onClick,
  active = false,
  className,
  ...rest
}) {
  const up = (delta ?? 0) >= 0;
  const positive =
    delta === undefined ? null : (up && good === 'up') || (!up && good === 'down');
  const toneClass = TONES[tone] ?? TONES.neutral;
  const Comp = onClick ? 'button' : 'div';

  return (
    <Comp
      {...(onClick ? { type: 'button', onClick, 'aria-pressed': active } : {})}
      className={cn(
        'grid min-w-0 content-start gap-2 rounded-lg bg-card p-3.5 sm:p-4 text-left text-card-foreground shadow-sm ring-1 ring-border',
        SQUIRCLE,
        onClick && 'cursor-pointer transition-colors hover:bg-surface-warm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus',
        active && toneClass.active,
        className
      )}
      {...rest}
    >
      <div className="flex items-center justify-between gap-2">
        <p className="truncate text-label text-muted-foreground">{label}</p>
        {Icon && (
          <span className={cn('flex h-8 w-8 shrink-0 items-center justify-center rounded-md', toneClass.icon)}>
            <Icon className="h-4 w-4" aria-hidden />
          </span>
        )}
      </div>
      <div className="flex items-end justify-between gap-3">
        <p className={cn('text-2xl font-semibold leading-none tabular-nums', toneClass.value)}>{value}</p>
        {trend && trend.length > 1 && (
          <Sparkline data={trend} color={trendColor} className="w-20" slot={1} height={28} />
        )}
      </div>
      {delta !== undefined && Number.isFinite(delta) && (
        <p className="flex flex-wrap items-center gap-1 text-xs">
          <span
            className={cn(
              'inline-flex items-center gap-0.5 font-semibold tabular-nums',
              positive ? 'text-success' : 'text-error'
            )}
          >
            {up ? (
              <ArrowUpRight className="size-3.5" aria-hidden />
            ) : (
              <ArrowDownRight className="size-3.5" aria-hidden />
            )}
            <span className="sr-only">{up ? 'Naik' : 'Turun'} </span>
            {formatQty(Math.abs(delta * 100).toFixed(1))}%
          </span>
          {period && <span className="text-muted-foreground">{period}</span>}
        </p>
      )}
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
    </Comp>
  );
}

export { ChartCard as Component };
