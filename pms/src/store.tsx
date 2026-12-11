import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { parseISO } from 'date-fns'
import { SEED_OOO_REASON, seedHousekeeping, seedNotes, seedReservations } from './data/seed'
import { toISO, uid } from './lib/format'
import { nightlyRate, overrideKey, rackRate, setRateOverrides } from './lib/pricing'
import type { GuestNote, HkEvent, Housekeeping, NoteTag, Payment, RateChange, Reservation, ResStatus, RoomTypeId } from './types'

// v2: bookings can be unassigned, plus rates, housekeeping history and guest notes.
const KEY = 'sage-harbor-pms:v2'
/** Who the demo user is. A real PMS would take this from the login. */
export const CURRENT_USER = 'You (front desk)'

interface Persisted {
  seededOn: string
  reservations: Reservation[]
  housekeeping: Record<string, Housekeeping>
  oooReasons: Record<string, string>
  hkLog: HkEvent[]
  rateOverrides: Record<string, number>
  rateLog: RateChange[]
  notes: GuestNote[]
}

function fresh(): Persisted {
  const today = new Date()
  const reservations = seedReservations(today)
  const housekeeping = seedHousekeeping(reservations, today)
  const ooo = Object.keys(housekeeping).find((id) => housekeeping[id] === 'out_of_order')
  const now = new Date().toISOString()
  return {
    seededOn: toISO(today),
    reservations,
    housekeeping,
    oooReasons: ooo ? { [ooo]: SEED_OOO_REASON } : {},
    hkLog: ooo ? [{ id: 'hk_seed', roomId: ooo, from: 'clean', to: 'out_of_order', reason: SEED_OOO_REASON, by: 'Maintenance', at: now }] : [],
    rateOverrides: {},
    rateLog: [],
    notes: seedNotes(reservations, today),
  }
}

function load(): Persisted {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) {
      const data = JSON.parse(raw) as Persisted
      // Re-seed if the demo is opened on a later day, so "today" always has activity.
      if (data.seededOn === toISO(new Date())) return { ...fresh(), ...data }
    }
  } catch {
    /* ignore corrupt storage */
  }
  return fresh()
}

interface Store extends Persisted {
  today: string
  addReservation: (r: Reservation) => void
  updateReservation: (id: string, patch: Partial<Reservation>) => void
  setStatus: (id: string, status: ResStatus) => void
  addPayment: (id: string, p: Omit<Payment, 'id' | 'date'>) => void
  assignRoom: (id: string, roomId: string | null) => void
  setHousekeeping: (roomId: string, s: Housekeeping, reason?: string) => void
  /** Override the Flexible rate for a room type on the given nights. Existing bookings keep their price. */
  setRate: (typeId: RoomTypeId, dates: string[], rate: number, reason: string) => void
  addNote: (n: { guestKey: string; reservationId?: string; resCode?: string; text: string; tags: NoteTag[] }) => void
  togglePin: (noteId: string) => void
  reset: () => void
}

const Ctx = createContext<Store | null>(null)

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<Persisted>(load)
  // Pricing reads overrides from a module-level table; keep it in step before anything renders.
  setRateOverrides(state.rateOverrides)

  useEffect(() => {
    localStorage.setItem(KEY, JSON.stringify(state))
  }, [state])

  const updateReservation = useCallback((id: string, patch: Partial<Reservation>) => {
    setState((s) => ({ ...s, reservations: s.reservations.map((r) => (r.id === id ? { ...r, ...patch } : r)) }))
  }, [])

  const value = useMemo<Store>(() => {
    const now = () => new Date().toISOString()
    const logHk = (s: Persisted, roomId: string, to: Housekeeping, reason?: string, by = CURRENT_USER): Persisted => {
      const from = s.housekeeping[roomId]
      if (from === to) return s
      const oooReasons = { ...s.oooReasons }
      if (to === 'out_of_order' && reason) oooReasons[roomId] = reason
      if (to !== 'out_of_order') delete oooReasons[roomId]
      return {
        ...s,
        housekeeping: { ...s.housekeeping, [roomId]: to },
        oooReasons,
        hkLog: [{ id: `hk_${uid()}`, roomId, from, to, reason, by, at: now() }, ...s.hkLog],
      }
    }
    return {
      ...state,
      today: toISO(new Date()),
      addReservation: (r) => setState((s) => ({ ...s, reservations: [...s.reservations, r] })),
      updateReservation,
      setStatus: (id, status) =>
        setState((s) => {
          const res = s.reservations.find((r) => r.id === id)
          let next = { ...s, reservations: s.reservations.map((r) => (r.id === id ? { ...r, status } : r)) }
          // A departure leaves the room dirty for housekeeping.
          if (res?.roomId && status === 'checked_out') next = logHk(next, res.roomId, 'dirty', 'Guest checked out', 'System')
          return next
        }),
      addPayment: (id, p) =>
        setState((s) => ({
          ...s,
          reservations: s.reservations.map((r) =>
            r.id === id ? { ...r, payments: [...r.payments, { ...p, id: `pay_${uid()}`, date: toISO(new Date()) }] } : r,
          ),
        })),
      assignRoom: (id, roomId) => updateReservation(id, { roomId }),
      setHousekeeping: (roomId, hk, reason) => setState((s) => logHk(s, roomId, hk, reason)),
      setRate: (typeId, dates, rate, reason) =>
        setState((s) => {
          const keys = dates.map((d) => overrideKey(typeId, d))
          // Lock today's price into bookings that already cover these nights, so nobody's bill moves.
          const reservations = s.reservations.map((r) => {
            if (r.roomTypeId !== typeId || r.status === 'cancelled' || r.status === 'checked_out') return r
            const hit = dates.filter((d) => d >= r.checkIn && d < r.checkOut && r.lockedRates?.[d] === undefined)
            if (!hit.length) return r
            const lockedRates = { ...r.lockedRates }
            for (const d of hit) lockedRates[d] = nightlyRate(typeId, parseISO(d), 'flex').rate
            return { ...r, lockedRates }
          })
          const from = dates.map((d) => s.rateOverrides[overrideKey(typeId, d)] ?? rackRate(typeId, parseISO(d)).rate)
          const rateOverrides = { ...s.rateOverrides }
          keys.forEach((k, i) => {
            if (Math.abs(rate - rackRate(typeId, parseISO(dates[i])).rate) < 0.005) delete rateOverrides[k]
            else rateOverrides[k] = rate
          })
          const change: RateChange = { id: `rate_${uid()}`, typeId, dates, from, to: rate, reason, by: CURRENT_USER, at: now() }
          return { ...s, reservations, rateOverrides, rateLog: [change, ...s.rateLog] }
        }),
      addNote: (n) => setState((s) => ({ ...s, notes: [{ ...n, id: `note_${uid()}`, by: CURRENT_USER, at: now() }, ...s.notes] })),
      togglePin: (noteId) => setState((s) => ({ ...s, notes: s.notes.map((n) => (n.id === noteId ? { ...n, pinned: !n.pinned } : n)) })),
      reset: () => setState(fresh()),
    }
  }, [state, updateReservation])

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useStore() {
  const s = useContext(Ctx)
  if (!s) throw new Error('useStore must be used inside StoreProvider')
  return s
}
