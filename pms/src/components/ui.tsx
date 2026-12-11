import clsx from 'clsx'
import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode, SelectHTMLAttributes } from 'react'
import { ROOM_TYPES } from '../data/hotel'
import type { Housekeeping, ResStatus, RoomTypeId } from '../types'

type BtnVariant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'sage'

export function Button({
  variant = 'secondary',
  size = 'md',
  className,
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: BtnVariant; size?: 'sm' | 'md' }) {
  return (
    <button
      className={clsx(
        'inline-flex items-center justify-center gap-2 rounded-lg font-medium transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-mist-500 disabled:cursor-not-allowed disabled:opacity-50',
        size === 'md' ? 'h-10 px-4 text-sm' : 'h-8 px-3 text-[13px]',
        variant === 'primary' && 'bg-mist-600 text-white shadow-sm shadow-mist-700/20 hover:bg-mist-700',
        variant === 'sage' && 'bg-sage-600 text-white shadow-sm hover:bg-sage-700',
        variant === 'secondary' && 'border border-line bg-white text-ink hover:border-mist-300 hover:bg-mist-50',
        variant === 'ghost' && 'text-muted hover:bg-mist-50 hover:text-ink',
        variant === 'danger' && 'border border-rose-200 bg-white text-rose-700 hover:bg-rose-50',
        className,
      )}
      {...rest}
    />
  )
}

export function Field({ label, error, hint, children, className }: { label: string; error?: string | false; hint?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <label className={clsx('block', className)}>
      <span className="mb-1.5 block text-[13px] font-medium text-ink/80">{label}</span>
      {children}
      {error ? <span className="mt-1 block text-xs text-rose-600">{error}</span> : hint ? <span className="mt-1 block text-xs text-muted">{hint}</span> : null}
    </label>
  )
}

const inputCls = (invalid?: boolean) =>
  clsx(
    'h-10 w-full rounded-lg border bg-white px-3 text-sm outline-none transition placeholder:text-muted/60 focus:ring-4',
    invalid ? 'border-rose-300 focus:border-rose-400 focus:ring-rose-100' : 'border-line focus:border-mist-400 focus:ring-mist-100',
  )

export function Input({ invalid, className, ...rest }: InputHTMLAttributes<HTMLInputElement> & { invalid?: boolean }) {
  return <input className={clsx(inputCls(invalid), className)} {...rest} />
}

export function Select({ invalid, className, children, ...rest }: SelectHTMLAttributes<HTMLSelectElement> & { invalid?: boolean }) {
  return (
    <select className={clsx(inputCls(invalid), 'appearance-none bg-[url("data:image/svg+xml;utf8,<svg xmlns=%27http://www.w3.org/2000/svg%27 viewBox=%270 0 20 20%27 fill=%27%2366757b%27><path d=%27M5.5 7.5l4.5 4.5 4.5-4.5%27 stroke=%27%2366757b%27 stroke-width=%271.6%27 fill=%27none%27/></svg>")] bg-[length:18px] bg-[right_10px_center] bg-no-repeat pr-9', className)} {...rest}>
      {children}
    </select>
  )
}

export function Card({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={clsx('rounded-2xl border border-line bg-white', className)}>{children}</div>
}

export const STATUS_META: Record<ResStatus, { label: string; chip: string; bar: string; dot: string }> = {
  confirmed: { label: 'Confirmed', chip: 'bg-mist-100 text-mist-700', bar: 'bg-mist-100 border-mist-400 text-mist-800 hover:bg-mist-200', dot: 'bg-mist-500' },
  checked_in: { label: 'In house', chip: 'bg-sage-100 text-sage-700', bar: 'bg-sage-200/80 border-sage-500 text-sage-800 hover:bg-sage-200', dot: 'bg-sage-500' },
  checked_out: { label: 'Checked out', chip: 'bg-stone-100 text-stone-600', bar: 'bg-stone-100 border-stone-300 text-stone-500 hover:bg-stone-200', dot: 'bg-stone-400' },
  cancelled: { label: 'Cancelled', chip: 'bg-rose-50 text-rose-700', bar: 'bg-rose-50 border-rose-300 text-rose-700', dot: 'bg-rose-400' },
}

export function StatusChip({ status }: { status: ResStatus }) {
  const m = STATUS_META[status]
  return (
    <span className={clsx('inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium', m.chip)}>
      <span className={clsx('size-1.5 rounded-full', m.dot)} />
      {m.label}
    </span>
  )
}

export const HK_META: Record<Housekeeping, { label: string; chip: string; dot: string }> = {
  clean: { label: 'Clean', chip: 'bg-mist-50 text-mist-700 ring-mist-200', dot: 'bg-mist-400' },
  inspected: { label: 'Inspected', chip: 'bg-sage-50 text-sage-700 ring-sage-200', dot: 'bg-sage-500' },
  dirty: { label: 'Dirty', chip: 'bg-amber-50 text-amber-700 ring-amber-200', dot: 'bg-amber-500' },
  out_of_order: { label: 'Out of order', chip: 'bg-rose-50 text-rose-700 ring-rose-200', dot: 'bg-rose-500' },
}

export function HkChip({ s }: { s: Housekeeping }) {
  const m = HK_META[s]
  return (
    <span className={clsx('inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset', m.chip)}>
      <span className={clsx('size-1.5 rounded-full', m.dot)} />
      {m.label}
    </span>
  )
}

export function TypeSwatch({ typeId, className }: { typeId: RoomTypeId; className?: string }) {
  return <span className={clsx('inline-block rounded-md bg-gradient-to-br', ROOM_TYPES[typeId].swatch, className ?? 'size-3')} />
}

export function Avatar({ first, last, className }: { first: string; last: string; className?: string }) {
  // Pick a soft tint from the name so the same guest always gets the same colour.
  const tints = ['bg-mist-100 text-mist-700', 'bg-sage-100 text-sage-700', 'bg-mist-200 text-mist-800', 'bg-sage-200 text-sage-800']
  const t = tints[(first.charCodeAt(0) + last.charCodeAt(0)) % tints.length]
  return (
    <span className={clsx('inline-flex shrink-0 items-center justify-center rounded-full font-semibold', t, className ?? 'size-9 text-sm')}>
      {(first[0] ?? '') + (last[0] ?? '')}
    </span>
  )
}

export function Kbd({ children, className }: { children: ReactNode; className?: string }) {
  return <kbd className={clsx('rounded border border-line bg-paper px-1.5 py-0.5 font-sans text-[11px] text-muted', className)}>{children}</kbd>
}
