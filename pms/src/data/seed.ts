import { addDays, differenceInCalendarDays } from 'date-fns'
import { quote, depositDue } from '../lib/pricing'
import { confirmationCode, toISO } from '../lib/format'
import type { Guest, Housekeeping, RatePlanId, Reservation, ResStatus, Source } from '../types'
import { ROOMS, ROOM_TYPES } from './hotel'

/** Small deterministic PRNG so the demo data is stable between reloads. */
function mulberry32(seed: number) {
  return () => {
    seed |= 0
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const PEOPLE: [string, string, string][] = [
  ['Amara', 'Okafor', 'she/her'],
  ['Mateo', 'Fernández', 'he/him'],
  ['Riley', 'Chen', 'they/them'],
  ['Priya', 'Natarajan', 'she/her'],
  ['Jonah', 'Whitfield', 'he/him'],
  ['Saoirse', 'Byrne', 'she/her'],
  ['Kai', 'Nakamura', 'he/they'],
  ['Lucía', 'Moreno', 'she/her'],
  ['Theo', 'Lindqvist', 'he/him'],
  ['Noor', 'Haddad', 'she/they'],
  ['Sam', 'Ellery', 'they/them'],
  ['Beatriz', 'Costa', 'she/her'],
  ['Ananya', 'Rao', 'she/her'],
  ['Malik', 'Johnson', 'he/him'],
  ['Wren', 'Abernathy', 'they/them'],
  ['Somchai', 'Prasert', 'he/him'],
  ['Isla', 'MacLeod', 'she/her'],
  ['Diego', 'Ramírez', 'he/him'],
  ['Hana', 'Kim', 'she/her'],
  ['Felix', 'Okonkwo', 'he/him'],
  ['Marisol', 'Vega', 'she/her'],
  ['Arjun', 'Mehta', 'he/him'],
  ['Elodie', 'Laurent', 'she/her'],
  ['Quinn', 'Harper', 'they/them'],
  ['Tomás', 'Silva', 'he/him'],
  ['Grace', 'Adeyemi', 'she/her'],
  ['Oliver', 'Brandt', 'he/him'],
  ['Mei', 'Tanaka', 'she/her'],
  ['Rafael', 'Souza', 'he/him'],
  ['Juniper', 'Hale', 'she/they'],
]

const PLACES = [
  { city: 'Seattle', region: 'WA', postal: '98101', country: 'US' },
  { city: 'Portland', region: 'OR', postal: '97205', country: 'US' },
  { city: 'Vancouver', region: 'BC', postal: 'V6B 1A1', country: 'CA' },
  { city: 'San Francisco', region: 'CA', postal: '94110', country: 'US' },
  { city: 'Austin', region: 'TX', postal: '78701', country: 'US' },
  { city: 'Lisbon', region: 'Lisboa', postal: '1100-148', country: 'PT' },
  { city: 'São Paulo', region: 'SP', postal: '01310-100', country: 'BR' },
  { city: 'Bangkok', region: 'Bangkok', postal: '10110', country: 'TH' },
  { city: 'Madrid', region: 'Madrid', postal: '28013', country: 'ES' },
  { city: 'Dublin', region: 'Dublin', postal: 'D02 X285', country: 'IE' },
]

const STREETS = ['Alder St', 'Cedar Ave', 'Harbor Way', 'Juniper Ln', 'Maple Ct', 'Water St', 'Hillcrest Rd']
const REQUESTS = ['', '', '', 'Late arrival, around 10 PM', 'Celebrating an anniversary', 'Feather-free pillows please', 'Quiet room away from the elevator', 'Travelling with a small dog', 'Early check-in if possible']
const SOURCES: Source[] = ['Direct', 'Direct', 'Booking.com', 'Expedia', 'Phone', 'Airbnb', 'Walk-in']
const PLANS: RatePlanId[] = ['flex', 'flex', 'bb', 'nonref']

export function seedReservations(today: Date): Reservation[] {
  const rnd = mulberry32(20261211)
  const pick = <T,>(a: T[]) => a[Math.floor(rnd() * a.length)]
  const out: Reservation[] = []
  const todayISO = toISO(today)

  for (const room of ROOMS) {
    let cursor = addDays(today, -14 + Math.floor(rnd() * 4))
    const end = addDays(today, 50)
    while (cursor < end) {
      const start = addDays(cursor, Math.floor(rnd() * 3))
      const len = 1 + Math.floor(rnd() * 4) + (rnd() < 0.15 ? 3 : 0)
      const checkOut = addDays(start, len)
      const offset = differenceInCalendarDays(start, today)
      // Fewer bookings the further out we go — like a real pickup curve.
      if (offset > 2 && rnd() < Math.min(0.75, offset / 55)) {
        cursor = addDays(start, 1 + Math.floor(rnd() * 3))
        continue
      }

      const [firstName, lastName, pronouns] = pick(PEOPLE)
      const place = pick(PLACES)
      const type = ROOM_TYPES[room.typeId]
      const adults = Math.min(type.maxOccupancy, 1 + Math.floor(rnd() * (type.maxOccupancy === 4 ? 3 : 2)))
      const children = type.maxOccupancy - adults > 0 && rnd() < 0.3 ? 1 : 0
      const ratePlan = pick(PLANS)
      const checkIn = toISO(start)
      const co = toISO(checkOut)

      let status: ResStatus = 'confirmed'
      if (co < todayISO) status = 'checked_out'
      else if (co === todayISO) status = rnd() < 0.55 ? 'checked_in' : 'checked_out'
      else if (checkIn < todayISO) status = 'checked_in'
      else if (checkIn === todayISO) status = rnd() < 0.3 ? 'checked_in' : 'confirmed'
      else if (rnd() < 0.04) status = 'cancelled'

      const guest: Guest = {
        firstName,
        lastName,
        pronouns,
        email: `${firstName}.${lastName}`.toLowerCase().normalize('NFD').replace(/[^a-z.]/g, '') + '@example.com',
        phone: `+1 (360) 555-${String(1000 + Math.floor(rnd() * 8999))}`,
        address: { line1: `${100 + Math.floor(rnd() * 8800)} ${pick(STREETS)}`, line2: '', ...place },
        vip: rnd() < 0.08,
      }

      const q = quote({ roomTypeId: room.typeId, checkIn, checkOut: co, ratePlan, adults })
      const brand = pick(['visa', 'mastercard', 'amex', 'visa'] as const)
      const depositPolicy = rnd() < 0.5 ? 'first' : 'none'
      const paidNow = status === 'checked_out' ? q.total : depositDue(q, depositPolicy, ratePlan)
      const createdAt = toISO(addDays(start, -(3 + Math.floor(rnd() * 40))))

      out.push({
        id: `res_${out.length + 1}`,
        code: confirmationCode(rnd),
        roomId: room.id,
        roomTypeId: room.typeId,
        checkIn,
        checkOut: co,
        adults,
        children,
        ratePlan,
        guest,
        payment: {
          method: 'card',
          depositPolicy,
          cardBrand: brand,
          last4: String(1000 + Math.floor(rnd() * 8999)),
          expiry: `0${1 + Math.floor(rnd() * 9)}/${28 + Math.floor(rnd() * 3)}`,
          holder: `${firstName} ${lastName}`,
        },
        payments:
          paidNow > 0 && status !== 'cancelled'
            ? [{ id: `pay_${out.length}`, amount: paidNow, method: 'card', date: createdAt, note: status === 'checked_out' ? 'Settled at checkout' : 'Deposit' }]
            : [],
        status,
        source: pick(SOURCES),
        requests: pick(REQUESTS),
        createdAt,
      })
      cursor = checkOut
    }
  }
  return out
}

export function seedHousekeeping(reservations: Reservation[], today: Date): Record<string, Housekeeping> {
  const rnd = mulberry32(7)
  const t = toISO(today)
  const hk: Record<string, Housekeeping> = {}
  for (const room of ROOMS) {
    const departedToday = reservations.some((r) => r.roomId === room.id && r.checkOut === t && r.status === 'checked_out')
    const roll = rnd()
    hk[room.id] = departedToday ? 'dirty' : roll < 0.12 ? 'dirty' : roll < 0.55 ? 'clean' : 'inspected'
  }
  // Put one room out of order: pick one that is empty tonight and has nobody arriving.
  const ooo = ROOMS.find((room) => !reservations.some((r) => r.roomId === room.id && isActive(r) && r.checkIn <= t && r.checkOut > t))
  if (ooo) hk[ooo.id] = 'out_of_order'
  return hk
}

export const isActive = (r: Reservation) => r.status !== 'cancelled'

export function overlaps(aIn: string, aOut: string, bIn: string, bOut: string) {
  return aIn < bOut && bIn < aOut
}

export function roomIsFree(reservations: Reservation[], roomId: string, checkIn: string, checkOut: string, ignoreId?: string) {
  return !reservations.some(
    (r) => r.roomId === roomId && r.id !== ignoreId && isActive(r) && overlaps(r.checkIn, r.checkOut, checkIn, checkOut),
  )
}
