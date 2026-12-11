import clsx from 'clsx'
import { CalendarPlus, Star } from 'lucide-react'
import { ROOMS, ROOM_TYPES } from '../data/hotel'
import { isActive } from '../data/seed'
import { fmtDate } from '../lib/format'
import { useStore } from '../store'
import { useToast } from '../components/Toast'
import { HK_META, TypeSwatch } from '../components/ui'
import type { Housekeeping } from '../types'

const ORDER: Housekeeping[] = ['dirty', 'clean', 'inspected', 'out_of_order']

export function RoomsPage({ onOpen, onBook }: { onOpen: (id: string) => void; onBook: (roomId: string) => void }) {
  const store = useStore()
  const toast = useToast()
  const t = store.today
  const floors = [...new Set(ROOMS.map((r) => r.floor))]

  return (
    <div className="space-y-6 px-4 py-5 sm:px-8 sm:py-6">
      <div>
        <h1 className="font-display text-2xl font-semibold">Rooms & housekeeping</h1>
        <p className="text-sm text-muted">Tap a status to update it. Checking a guest out marks the room dirty automatically.</p>
      </div>

      {floors.map((f) => (
        <section key={f}>
          <h2 className="mb-3 text-xs font-medium uppercase tracking-wider text-muted">Floor {f}</h2>
          <div className="grid grid-cols-[repeat(auto-fill,minmax(230px,1fr))] gap-3">
            {ROOMS.filter((r) => r.floor === f).map((room) => {
              const hk = store.housekeeping[room.id]
              const current = store.reservations.find((r) => r.roomId === room.id && r.status === 'checked_in')
              const next = store.reservations
                .filter((r) => r.roomId === room.id && isActive(r) && r.status === 'confirmed' && r.checkIn >= t)
                .sort((a, b) => a.checkIn.localeCompare(b.checkIn))[0]
              return (
                <div key={room.id} className={clsx('rounded-2xl border bg-white p-4 transition hover:shadow-sm', hk === 'out_of_order' ? 'border-rose-200' : 'border-line')}>
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="text-xl font-semibold tabular-nums">{room.number}</p>
                      <p className="flex items-center gap-1.5 text-xs text-muted"><TypeSwatch typeId={room.typeId} className="size-2.5" /> {ROOM_TYPES[room.typeId].name} · {room.view}</p>
                    </div>
                    <span className={clsx('rounded-full px-2 py-0.5 text-[11px] font-medium', current ? 'bg-sage-100 text-sage-700' : 'bg-mist-50 text-mist-700')}>{current ? 'Occupied' : 'Vacant'}</span>
                  </div>
                  <div className="mt-3 grid grid-cols-4 gap-1 rounded-lg bg-paper p-1">
                    {ORDER.map((s) => (
                      <button
                        key={s}
                        title={HK_META[s].label}
                        onClick={() => {
                          store.setHousekeeping(room.id, s)
                          toast({ tone: 'success', title: `Room ${room.number} → ${HK_META[s].label}` })
                        }}
                        className={clsx('flex flex-col items-center gap-1 rounded-md py-1.5 text-[10px] font-medium transition', hk === s ? 'bg-white text-ink shadow-sm' : 'text-muted hover:text-ink')}
                      >
                        <span className={clsx('size-2 rounded-full', HK_META[s].dot, hk !== s && 'opacity-40')} />
                        {s === 'out_of_order' ? 'OOO' : HK_META[s].label}
                      </button>
                    ))}
                  </div>
                  <div className="mt-3 space-y-1 text-xs">
                    {current ? (
                      <button onClick={() => onOpen(current.id)} className="flex w-full items-center gap-1 truncate text-left hover:text-mist-700">
                        <span className="text-muted">Guest:</span> <span className="font-medium">{current.guest.firstName} {current.guest.lastName}</span>
                        {current.guest.vip && <Star className="size-3 fill-amber-400 text-amber-500" />}
                        <span className="ml-auto text-muted">until {fmtDate(current.checkOut, 'MMM d')}</span>
                      </button>
                    ) : (
                      <p className="text-muted">No guest in house</p>
                    )}
                    {next ? (
                      <button onClick={() => onOpen(next.id)} className="flex w-full items-center gap-1 truncate text-left hover:text-mist-700">
                        <span className="text-muted">Next:</span> <span className="font-medium">{next.guest.lastName}</span>
                        <span className={clsx('ml-auto', next.checkIn === t ? 'font-medium text-sage-700' : 'text-muted')}>{next.checkIn === t ? 'arrives today' : fmtDate(next.checkIn, 'MMM d')}</span>
                      </button>
                    ) : (
                      <button onClick={() => onBook(room.id)} className="flex items-center gap-1 font-medium text-mist-700 hover:underline">
                        <CalendarPlus className="size-3.5" /> Book this room
                      </button>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        </section>
      ))}
    </div>
  )
}
