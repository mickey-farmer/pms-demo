import clsx from 'clsx'
import { BookOpen, ExternalLink } from 'lucide-react'
import type { ReactNode } from 'react'
import { BADGE_BY_ID } from '../data/curriculum'
import { KB_BY_ID } from '../data/kb'
import type { Verification } from '../types'

export function Ring({ value, size = 96, stroke = 9, children }: { value: number; size?: number; stroke?: number; children?: ReactNode }) {
  const r = (size - stroke) / 2
  const c = 2 * Math.PI * r
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="currentColor" strokeWidth={stroke} className="text-mist-100" />
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="currentColor" strokeWidth={stroke} strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - Math.min(1, value))} className="text-sage-500 transition-[stroke-dashoffset] duration-700" />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">{children}</div>
    </div>
  )
}

const TONE = {
  sage: 'from-sage-200 via-sage-100 to-sage-300 ring-sage-300',
  mist: 'from-mist-200 via-mist-100 to-mist-300 ring-mist-300',
  sand: 'from-amber-100 via-amber-50 to-amber-200 ring-amber-200',
}

export function Medal({ id, earned, size = 'md', shine }: { id: string; earned: boolean; size?: 'sm' | 'md' | 'lg'; shine?: boolean }) {
  const b = BADGE_BY_ID[id]
  const dim = size === 'lg' ? 'size-24 text-4xl' : size === 'md' ? 'size-14 text-2xl' : 'size-9 text-base'
  return (
    <span
      title={`${b.name} · ${b.blurb}`}
      className={clsx(
        'relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-gradient-to-br ring-2 ring-offset-2 ring-offset-white',
        dim,
        earned ? TONE[b.tone] : 'from-stone-100 to-stone-200 ring-stone-200 grayscale',
        shine && earned && 'badge-shine',
      )}
    >
      <span className={clsx(!earned && 'opacity-30')}>{b.icon}</span>
    </span>
  )
}

export const VERIFY_STYLE: Record<Verification, string> = {
  'AI draft': 'bg-stone-100 text-stone-600',
  'In review': 'bg-mist-100 text-mist-700',
  Verified: 'bg-sage-100 text-sage-700',
  'Needs update': 'bg-amber-100 text-amber-800',
}

export function VerifyChip({ v }: { v: Verification }) {
  return <span className={clsx('whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] font-medium', VERIFY_STYLE[v])}>{v}</span>
}

export function KbSource({ ids }: { ids: string[] }) {
  return (
    <div className="rounded-2xl border border-line bg-white p-4">
      <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-muted"><BookOpen className="size-3.5" /> Built from the Knowledge Hub</p>
      <ul className="space-y-1.5">
        {ids.map((id) => {
          const a = KB_BY_ID[id]
          return (
            <li key={id} className="flex items-center gap-2 text-sm">
              <span className="font-mono text-[11px] text-muted">{id}</span>
              <a href={a.url} target="_blank" rel="noreferrer" className="flex min-w-0 flex-1 items-center gap-1 truncate hover:text-mist-700 hover:underline">
                {a.title} <ExternalLink className="size-3 shrink-0" />
              </a>
              <VerifyChip v={a.verification} />
            </li>
          )
        })}
      </ul>
      <p className="mt-2 text-[11px] text-muted">If the lesson and the article ever disagree, the article wins. Tell your trainer.</p>
    </div>
  )
}

export const KIND_LABEL = { read: 'Read', practice: 'Practice', scenario: 'Scenarios' } as const
