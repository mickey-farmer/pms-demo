import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { seedHousekeeping, seedReservations } from './data/seed'
import { toISO, uid } from './lib/format'
import type { Housekeeping, Payment, Reservation, ResStatus } from './types'

const KEY = 'sage-harbor-pms:v1'

interface Persisted {
  seededOn: string
  reservations: Reservation[]
  housekeeping: Record<string, Housekeeping>
}

function fresh(): Persisted {
  const today = new Date()
  const reservations = seedReservations(today)
  return { seededOn: toISO(today), reservations, housekeeping: seedHousekeeping(reservations, today) }
}

function load(): Persisted {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) {
      const data = JSON.parse(raw) as Persisted
      // Re-seed if the demo is opened on a later day, so "today" always has activity.
      if (data.seededOn === toISO(new Date())) return data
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
  setHousekeeping: (roomId: string, s: Housekeeping) => void
  reset: () => void
}

const Ctx = createContext<Store | null>(null)

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<Persisted>(load)

  useEffect(() => {
    localStorage.setItem(KEY, JSON.stringify(state))
  }, [state])

  const updateReservation = useCallback((id: string, patch: Partial<Reservation>) => {
    setState((s) => ({ ...s, reservations: s.reservations.map((r) => (r.id === id ? { ...r, ...patch } : r)) }))
  }, [])

  const value = useMemo<Store>(
    () => ({
      ...state,
      today: toISO(new Date()),
      addReservation: (r) => setState((s) => ({ ...s, reservations: [...s.reservations, r] })),
      updateReservation,
      setStatus: (id, status) =>
        setState((s) => {
          const res = s.reservations.find((r) => r.id === id)
          const housekeeping = { ...s.housekeeping }
          // A departure leaves the room dirty for housekeeping.
          if (res && status === 'checked_out') housekeeping[res.roomId] = 'dirty'
          return { ...s, housekeeping, reservations: s.reservations.map((r) => (r.id === id ? { ...r, status } : r)) }
        }),
      addPayment: (id, p) =>
        setState((s) => ({
          ...s,
          reservations: s.reservations.map((r) =>
            r.id === id ? { ...r, payments: [...r.payments, { ...p, id: `pay_${uid()}`, date: toISO(new Date()) }] } : r,
          ),
        })),
      setHousekeeping: (roomId, hk) => setState((s) => ({ ...s, housekeeping: { ...s.housekeeping, [roomId]: hk } })),
      reset: () => setState(fresh()),
    }),
    [state, updateReservation],
  )

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useStore() {
  const s = useContext(Ctx)
  if (!s) throw new Error('useStore must be used inside StoreProvider')
  return s
}
