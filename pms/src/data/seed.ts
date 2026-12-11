import { addDays, differenceInCalendarDays } from 'date-fns'
import { quote, depositDue } from '../lib/pricing'
import { confirmationCode, toISO } from '../lib/format'
import type { Guest, GuestNote, Housekeeping, NoteTag, RatePlanId, Reservation, ResStatus, Source } from '../types'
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

  // Most future bookings hold a room *type*, not a room: the desk assigns rooms on the day.
  // Keep a few pre-assigned (special requests, connecting rooms...) and half of today's arrivals.
  const assign = mulberry32(42)
  for (const r of out) {
    if (r.status !== 'confirmed') continue
    const keep = r.checkIn === todayISO ? assign() < 0.5 : assign() < 0.2
    if (!keep) r.roomId = null
  }
  return out
}

/** A handful of notes on returning guests, so profiles have history from day one. */
export function seedNotes(reservations: Reservation[], today: Date): GuestNote[] {
  const byEmail = (first: string) => reservations.filter((r) => r.guest.firstName === first).sort((a, b) => a.checkIn.localeCompare(b.checkIn))
  const notes: GuestNote[] = []
  const add = (first: string, text: string, tags: NoteTag[], daysAgo: number, opts: { pinned?: boolean; by?: string } = {}) => {
    const stays = byEmail(first)
    if (!stays.length) return
    const at = addDays(today, -daysAgo)
    // Attach to the most recent stay that had started by then.
    const stay = [...stays].reverse().find((r) => r.checkIn <= toISO(at)) ?? stays[0]
    const email = stay.guest.email.toLowerCase()
    notes.push({
      id: `note_${notes.length + 1}`,
      guestKey: email,
      reservationId: stay.id,
      resCode: stay.code,
      text,
      tags,
      pinned: opts.pinned,
      by: opts.by ?? 'Front desk',
      at: `${toISO(at)}T${String(8 + (notes.length % 10)).padStart(2, '0')}:15:00`,
    })
  }
  add('Amara', 'Always asks for a high floor away from the ice machine. Takes oat milk with coffee.', ['preference'], 220, { pinned: true, by: 'Riley C.' })
  add('Amara', 'Left a lovely review mentioning Noor by name. Sent a thank-you card.', ['great'], 40, { by: 'Noor H.' })
  add('Felix', 'Raised his voice at the desk over the amenity fee and used abusive language toward staff. Manager stepped in; fee explained, not waived.', ['caution', 'billing'], 63, { pinned: true, by: 'Shift lead' })
  add('Felix', 'Calm this stay. Explained the amenity fee up front at check-in, no issues.', ['billing'], 9, { by: 'Front desk' })
  add('Wren', 'Uses a wheelchair: needs a ground-floor room with the roll-in shower (101 or 102).', ['accessibility'], 120, { pinned: true, by: 'Front desk' })
  add('Isla', 'Heater in 205 failed overnight. Moved to 207, comped one night (approved by GM).', ['issue'], 18, { by: 'Shift lead' })
  add('Mateo', 'Regular since 2024, comes for the folk festival. Likes room 104, the garden view.', ['great', 'preference'], 300, { pinned: true })
  add('Somchai', 'Card declined twice at check-in; paid by bank transfer instead. Ask for the deposit up front.', ['billing'], 75)
  add('Juniper', 'Travels with a service dog (Biscuit). No pet fee applies to service animals.', ['accessibility', 'preference'], 30)
  add('Oliver', 'Damaged the bathroom door (forced lock). Charged $180 repair, guest disputed it, upheld by GM.', ['caution', 'issue'], 140, { by: 'GM' })
  add('Hana', 'Allergic to feathers: synthetic pillows and duvet, every time.', ['preference', 'accessibility'], 95, { pinned: true })
  add('Priya', 'Booked the anniversary package; sent a cheese plate up on night two. Very happy.', ['great'], 12)
  return notes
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
  // Put one room out of order: empty tonight, and its room type can spare it for the next week.
  const spare = (room: (typeof ROOMS)[number]) => {
    for (let i = 0; i < 7; i++) {
      const iso = toISO(addDays(today, i))
      const rooms = ROOMS.filter((x) => x.typeId === room.typeId).length
      const held = reservations.filter((r) => r.roomTypeId === room.typeId && isActive(r) && r.status !== 'checked_out' && r.checkIn <= iso && r.checkOut > iso).length
      if (rooms - held < 1) return false
    }
    return true
  }
  const busy = (id: string, pred: (r: Reservation) => boolean) => reservations.some((r) => r.roomId === id && isActive(r) && r.checkOut > t && pred(r))
  const ooo =
    ROOMS.find((room) => spare(room) && !busy(room.id, () => true)) ??
    // Fallback: no one is in the room, so move its future (not yet arrived) bookings back to unassigned.
    ROOMS.find((room) => spare(room) && !busy(room.id, (r) => r.status === 'checked_in' || r.checkIn <= t))
  if (ooo) {
    hk[ooo.id] = 'out_of_order'
    for (const r of reservations) if (r.roomId === ooo.id && r.status === 'confirmed' && r.checkIn > t) r.roomId = null
  }
  return hk
}

export const SEED_OOO_REASON = 'Shower valve leaking into the room below. Plumber booked for Monday.'

export const isActive = (r: Reservation) => r.status !== 'cancelled'

export function overlaps(aIn: string, aOut: string, bIn: string, bOut: string) {
  return aIn < bOut && bIn < aOut
}

export function roomIsFree(reservations: Reservation[], roomId: string, checkIn: string, checkOut: string, ignoreId?: string) {
  return !reservations.some(
    (r) => r.roomId === roomId && r.id !== ignoreId && isActive(r) && overlaps(r.checkIn, r.checkOut, checkIn, checkOut),
  )
}
