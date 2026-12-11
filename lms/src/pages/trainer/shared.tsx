import clsx from 'clsx'
import type { ReactNode } from 'react'

export function PageHead({ title, sub, children }: { title: string; sub: ReactNode; children?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wider text-sage-600">Trainer view</p>
        <h1 className="font-display text-3xl font-semibold">{title}</h1>
        <p className="mt-1 max-w-2xl text-sm text-muted">{sub}</p>
      </div>
      {children}
    </div>
  )
}

export function Stat({ label, value, hint, tone = 'mist' }: { label: string; value: ReactNode; hint?: ReactNode; tone?: 'mist' | 'sage' | 'amber' }) {
  return (
    <div className="rounded-2xl border border-line bg-white p-4">
      <p className="text-xs font-medium text-muted">{label}</p>
      <p className={clsx('mt-1 font-display text-3xl font-semibold tabular-nums', tone === 'sage' ? 'text-sage-700' : tone === 'amber' ? 'text-amber-700' : 'text-mist-800')}>{value}</p>
      {hint && <p className="mt-1 text-xs text-muted">{hint}</p>}
    </div>
  )
}

export function Bar({ value, tone = 'sage' }: { value: number; tone?: 'sage' | 'mist' | 'amber' | 'rose' }) {
  const color = { sage: 'bg-sage-500', mist: 'bg-mist-500', amber: 'bg-amber-400', rose: 'bg-rose-400' }[tone]
  return (
    <div className="h-1.5 w-full overflow-hidden rounded-full bg-mist-100">
      <div className={clsx('h-full rounded-full transition-all', color)} style={{ width: `${Math.round(Math.min(1, value) * 100)}%` }} />
    </div>
  )
}

export const DemoNote = ({ children }: { children: ReactNode }) => (
  <p className="rounded-xl border border-dashed border-line bg-white/60 px-4 py-2.5 text-xs text-muted">{children}</p>
)

export function localTime(iso: string, tz: string, withDay = false) {
  return new Intl.DateTimeFormat('en-US', { timeZone: tz, hour: 'numeric', minute: '2-digit', ...(withDay ? { weekday: 'short' } : {}) }).format(new Date(iso))
}
