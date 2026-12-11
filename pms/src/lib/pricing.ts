import { addDays, differenceInCalendarDays, getDay, parseISO } from 'date-fns'
import { PRICING, RATE_PLANS, ROOM_TYPES } from '../data/hotel'
import type { DepositPolicy, RatePlanId, Reservation, RoomTypeId } from '../types'
import { toISO } from './format'

export interface NightLine {
  date: string
  rate: number
  weekend: boolean
}

export interface Quote {
  nights: NightLine[]
  nightCount: number
  roomSubtotal: number
  fees: { label: string; amount: number }[]
  feesTotal: number
  taxable: number
  taxes: { label: string; rate: number; amount: number }[]
  taxTotal: number
  total: number
  avgNightly: number
}

const round = (n: number) => Math.round(n * 100) / 100

/*
 * Manual rate overrides, keyed `${typeId}:${yyyy-MM-dd}` → Flexible rate for that night.
 * The PMS store keeps this in sync; anything else (like the Academy) sees the published rates.
 */
let OVERRIDES: Record<string, number> = {}
export function setRateOverrides(o: Record<string, number>) {
  OVERRIDES = o
}
export const overrideKey = (typeId: RoomTypeId, iso: string) => `${typeId}:${iso}`

/** The published (rack) rate before any override: base rate plus the weekend uplift. */
export function rackRate(typeId: RoomTypeId, date: Date) {
  const dow = getDay(date)
  const weekend = dow === 5 || dow === 6
  return { rate: round(ROOM_TYPES[typeId].baseRate * (weekend ? 1 + PRICING.weekendUplift : 1)), weekend }
}

export function nightCount(checkIn: string, checkOut: string) {
  return Math.max(0, differenceInCalendarDays(parseISO(checkOut), parseISO(checkIn)))
}

/** Nightly room rate (before taxes/fees) for a room type on a given night. */
export function nightlyRate(typeId: RoomTypeId, date: Date, ratePlan: RatePlanId = 'flex', locked?: Record<string, number>) {
  const rack = rackRate(typeId, date)
  const iso = toISO(date)
  const base = locked?.[iso] ?? OVERRIDES[overrideKey(typeId, iso)] ?? rack.rate
  return { rate: round(base * RATE_PLANS[ratePlan].multiplier), weekend: rack.weekend, overridden: base !== rack.rate }
}

export function quote(args: {
  roomTypeId: RoomTypeId
  checkIn: string
  checkOut: string
  ratePlan: RatePlanId
  adults: number
  lockedRates?: Record<string, number>
}): Quote {
  const n = nightCount(args.checkIn, args.checkOut)
  const start = parseISO(args.checkIn)
  const nights: NightLine[] = []
  for (let i = 0; i < n; i++) {
    const d = addDays(start, i)
    const { rate, weekend } = nightlyRate(args.roomTypeId, d, args.ratePlan, args.lockedRates)
    nights.push({ date: toISO(d), rate, weekend })
  }
  const roomSubtotal = round(nights.reduce((s, x) => s + x.rate, 0))

  const fees: { label: string; amount: number }[] = []
  const plan = RATE_PLANS[args.ratePlan]
  if (plan.perAdultAddOn > 0 && n > 0) {
    fees.push({ label: `Breakfast · ${args.adults} × ${n} nights`, amount: round(plan.perAdultAddOn * args.adults * n) })
  }
  const extraAdults = Math.max(0, args.adults - 2)
  if (extraAdults > 0 && n > 0) {
    fees.push({ label: `Extra adult · ${extraAdults} × ${n} nights`, amount: round(PRICING.extraAdultFee * extraAdults * n) })
  }
  if (n > 0) fees.push({ label: `Amenity fee · ${n} nights`, amount: round(PRICING.amenityFee * n) })
  const feesTotal = round(fees.reduce((s, f) => s + f.amount, 0))

  const taxable = round(roomSubtotal + feesTotal)
  const taxes = PRICING.taxes.map((t) => ({ label: t.label, rate: t.rate, amount: round(taxable * t.rate) }))
  const taxTotal = round(taxes.reduce((s, t) => s + t.amount, 0))
  const total = round(taxable + taxTotal)

  return {
    nights,
    nightCount: n,
    roomSubtotal,
    fees,
    feesTotal,
    taxable,
    taxes,
    taxTotal,
    total,
    avgNightly: n ? round(roomSubtotal / n) : 0,
  }
}

export function quoteFor(r: Reservation) {
  return quote({ roomTypeId: r.roomTypeId, checkIn: r.checkIn, checkOut: r.checkOut, ratePlan: r.ratePlan, adults: r.adults, lockedRates: r.lockedRates })
}

/** Amount to collect at booking. Non-refundable plans always charge in full. */
export function depositDue(q: Quote, policy: DepositPolicy, ratePlan: RatePlanId) {
  if (ratePlan === 'nonref') return q.total
  if (policy === 'full') return q.total
  if (policy === 'first' && q.nights.length) {
    const first = q.nights[0].rate
    return round(first * (1 + PRICING.taxes.reduce((s, t) => s + t.rate, 0)))
  }
  return 0
}

export function paidTotal(r: Reservation) {
  return round(r.payments.reduce((s, p) => s + p.amount, 0))
}

export function balance(r: Reservation) {
  if (r.status === 'cancelled') return 0
  return round(quoteFor(r).total - paidTotal(r))
}
