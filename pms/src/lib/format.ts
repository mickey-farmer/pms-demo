import { format, parseISO } from 'date-fns'

export const toISO = (d: Date) => format(d, 'yyyy-MM-dd')

const money = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' })
export const fmtMoney = (n: number) => money.format(n)
export const fmtMoney0 = (n: number) =>
  new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(n)

export const fmtDate = (iso: string, pattern = 'EEE, MMM d') => format(parseISO(iso), pattern)
export const fmtRange = (a: string, b: string) => {
  const A = parseISO(a)
  const B = parseISO(b)
  const sameMonth = A.getMonth() === B.getMonth()
  return `${format(A, 'MMM d')} – ${format(B, sameMonth ? 'd, yyyy' : 'MMM d, yyyy')}`
}

export const initials = (first: string, last: string) => `${first[0] ?? ''}${last[0] ?? ''}`.toUpperCase()

export const uid = () => Math.random().toString(36).slice(2, 10)

/** Confirmation codes like SH-7K4Q2 (no ambiguous 0/O/1/I). */
export function confirmationCode(rand: () => number = Math.random) {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  let s = ''
  for (let i = 0; i < 5; i++) s += chars[Math.floor(rand() * chars.length)]
  return `SH-${s}`
}
