import { addDays, parseISO } from 'date-fns'
import { ROOMS, ROOM_BY_ID } from '../data/hotel'
import { isActive, overlaps, roomIsFree } from '../data/seed'
import type { Guest, GuestNote, Housekeeping, NoteTag, Reservation, RoomTypeId } from '../types'
import { quoteFor } from './pricing'
import { toISO } from './format'

/* ── rooms & availability ──────────────────────────────────────────────── */

export const roomNumber = (r: Reservation) => (r.roomId ? ROOM_BY_ID[r.roomId].number : null)
export const roomLabel = (r: Reservation) => roomNumber(r) ?? 'Unassigned'

/**
 * Rooms of a type still sellable for every night of a stay. Unassigned bookings still
 * hold a room of their type, so they count against inventory even without a room number.
 */
export function typeAvailability(
  reservations: Reservation[],
  housekeeping: Record<string, Housekeeping>,
  typeId: RoomTypeId,
  checkIn: string,
  checkOut: string,
  ignoreId?: string,
) {
  const rooms = ROOMS.filter((r) => r.typeId === typeId && housekeeping[r.id] !== 'out_of_order').length
  let min = rooms
  for (let d = parseISO(checkIn); toISO(d) < checkOut; d = addDays(d, 1)) {
    const iso = toISO(d)
    const held = reservations.filter((r) => r.id !== ignoreId && isActive(r) && r.status !== 'checked_out' && r.roomTypeId === typeId && r.checkIn <= iso && r.checkOut > iso).length
    min = Math.min(min, rooms - held)
  }
  return Math.max(0, min)
}

/** Rooms that could take this booking: right type, not out of order, nobody else in them for the stay. */
export function assignableRooms(reservations: Reservation[], housekeeping: Record<string, Housekeeping>, typeId: RoomTypeId, checkIn: string, checkOut: string, ignoreId?: string) {
  const order: Record<Housekeeping, number> = { inspected: 0, clean: 1, dirty: 2, out_of_order: 3 }
  return ROOMS.filter((r) => r.typeId === typeId && housekeeping[r.id] !== 'out_of_order' && roomIsFree(reservations, r.id, checkIn, checkOut, ignoreId))
    .sort((a, b) => order[housekeeping[a.id]] - order[housekeeping[b.id]] || a.number.localeCompare(b.number))
}

/** Stack unassigned bookings of one type into as few calendar lanes as possible. */
export function unassignedLanes(reservations: Reservation[], typeId: RoomTypeId) {
  const items = reservations.filter((r) => r.roomTypeId === typeId && !r.roomId && isActive(r)).sort((a, b) => a.checkIn.localeCompare(b.checkIn))
  const lanes: Reservation[][] = []
  for (const r of items) {
    const lane = lanes.find((l) => !l.some((x) => overlaps(x.checkIn, x.checkOut, r.checkIn, r.checkOut)))
    if (lane) lane.push(r)
    else lanes.push([r])
  }
  return lanes
}

/* ── guests & notes ────────────────────────────────────────────────────── */

/** A guest profile is everyone booked under the same email (or name, if there's no email). */
export const guestKey = (g: Pick<Guest, 'email' | 'firstName' | 'lastName'>) =>
  (g.email.trim() || `${g.firstName} ${g.lastName}`).toLowerCase()

export interface GuestProfile {
  key: string
  guest: Guest // details from the most recent booking
  stays: Reservation[] // newest first
  nights: number
  spend: number
  notes: GuestNote[] // newest first
  tags: NoteTag[]
}

export function buildProfiles(reservations: Reservation[], notes: GuestNote[]) {
  const map = new Map<string, GuestProfile>()
  const sorted = [...reservations].sort((a, b) => b.checkIn.localeCompare(a.checkIn))
  for (const r of sorted) {
    const key = guestKey(r.guest)
    let p = map.get(key)
    if (!p) {
      p = { key, guest: r.guest, stays: [], nights: 0, spend: 0, notes: [], tags: [] }
      map.set(key, p)
    }
    p.stays.push(r)
    if (isActive(r)) {
      p.nights += Math.round((parseISO(r.checkOut).getTime() - parseISO(r.checkIn).getTime()) / 86_400_000)
      p.spend += quoteFor(r).total
    }
    if (r.guest.vip) p.guest = { ...p.guest, vip: true }
  }
  for (const n of [...notes].sort((a, b) => b.at.localeCompare(a.at))) map.get(n.guestKey)?.notes.push(n)
  for (const p of map.values()) p.tags = TAG_ORDER.filter((t) => p.notes.some((n) => n.tags.includes(t)))
  return map
}

export const TAG_ORDER: NoteTag[] = ['caution', 'issue', 'great', 'preference', 'accessibility', 'billing']

export const TAG_META: Record<NoteTag, { label: string; emoji: string; chip: string; hint: string }> = {
  great: { label: 'Great guest', emoji: '💚', chip: 'bg-sage-100 text-sage-800 ring-sage-200', hint: 'Lovely to host; worth a little extra' },
  preference: { label: 'Preference', emoji: '🛏️', chip: 'bg-mist-100 text-mist-800 ring-mist-200', hint: 'Room, pillows, floor, timing' },
  accessibility: { label: 'Accessibility', emoji: '♿', chip: 'bg-indigo-50 text-indigo-700 ring-indigo-200', hint: 'Mobility, hearing, dietary or other needs' },
  issue: { label: 'Issue', emoji: '⚠️', chip: 'bg-amber-100 text-amber-800 ring-amber-200', hint: 'Something went wrong on a stay' },
  caution: { label: 'Caution', emoji: '🚩', chip: 'bg-rose-100 text-rose-800 ring-rose-200', hint: 'Abusive, damage, policy problems' },
  billing: { label: 'Billing', emoji: '💳', chip: 'bg-stone-100 text-stone-700 ring-stone-200', hint: 'Disputes, direct bill, special terms' },
}
