import type { CardBrand } from '../types'

export function detectBrand(num: string): CardBrand {
  const n = num.replace(/\D/g, '')
  if (/^4/.test(n)) return 'visa'
  if (/^(5[1-5]|2[2-7])/.test(n)) return 'mastercard'
  if (/^3[47]/.test(n)) return 'amex'
  if (/^(6011|65|64[4-9])/.test(n)) return 'discover'
  return 'unknown'
}

export function luhn(num: string) {
  const n = num.replace(/\D/g, '')
  if (n.length < 12) return false
  let sum = 0
  let dbl = false
  for (let i = n.length - 1; i >= 0; i--) {
    let d = Number(n[i])
    if (dbl) {
      d *= 2
      if (d > 9) d -= 9
    }
    sum += d
    dbl = !dbl
  }
  return sum % 10 === 0
}

export function formatCardNumber(raw: string) {
  const n = raw.replace(/\D/g, '')
  const brand = detectBrand(n)
  if (brand === 'amex') {
    const d = n.slice(0, 15)
    return [d.slice(0, 4), d.slice(4, 10), d.slice(10)].filter(Boolean).join(' ')
  }
  return n.slice(0, 16).replace(/(.{4})/g, '$1 ').trim()
}

export function formatExpiry(raw: string) {
  const n = raw.replace(/\D/g, '').slice(0, 4)
  return n.length > 2 ? `${n.slice(0, 2)}/${n.slice(2)}` : n
}

export function expiryValid(exp: string, now = new Date()) {
  const m = /^(\d{2})\/(\d{2})$/.exec(exp)
  if (!m) return false
  const month = Number(m[1])
  const year = 2000 + Number(m[2])
  if (month < 1 || month > 12) return false
  const endOfMonth = new Date(year, month, 0, 23, 59)
  return endOfMonth >= now
}

export const cvcLength = (brand: CardBrand) => (brand === 'amex' ? 4 : 3)

export const BRAND_LABEL: Record<CardBrand, string> = {
  visa: 'Visa',
  mastercard: 'Mastercard',
  amex: 'American Express',
  discover: 'Discover',
  unknown: 'Card',
}

export const BRAND_GRADIENT: Record<CardBrand, string> = {
  visa: 'from-mist-600 to-mist-800',
  mastercard: 'from-ink to-sage-700',
  amex: 'from-sage-500 to-mist-600',
  discover: 'from-sage-600 to-sage-800',
  unknown: 'from-slate-500 to-slate-700',
}
