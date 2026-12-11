import clsx from 'clsx'
import { format, parseISO } from 'date-fns'
import { CalendarPlus, History, Star, Wrench } from 'lucide-react'
import { useState } from 'react'
import { ROOMS, ROOM_TYPES } from '../data/hotel'
import { isActive } from '../data/seed'
import { fmtDate } from '../lib/format'
import { useStore } from '../store'
import { useToast } from '../components/Toast'
import { Button, HK_META, Input, TypeSwatch } from '../components/ui'
import type { Housekeeping, Room } from '../types'

const ORDER: Housekeeping[] = ['dirty', 'clean', 'inspected', 'out_of_order']
const OOO_REASONS = ['Plumbing', 'Electrical / HVAC', 'Damage', 'Deep clean / pest control', 'Renovation']

export function RoomsPage({ onOpen, onBook }: { onOpen: (id: string) => void; onBook: (roomId: string) => void }) {
  const store = useStore()
  const toast = useToast()
  const t = store.today
  const floors = [...new Set(ROOMS.map((r) => r.floor))]
  const [filter, setFilter] = useState<Housekeeping | 'all'>('all')
  const [oooFor, setOooFor] = useState<string | null>(null)
  const [historyFor, setHistoryFor] = useState<string | null>(null)
  const count = (s: Housekeeping) => ROOMS.filter((r) => store.housekeeping[r.id] === s).length
  const shown = (r: Room) => filter === 'all' || store.housekeeping[r.id] === filter

  return (
    <div className="space-y-6 px-4 py-5 sm:px-8 sm:py-6">
      <div>
        <h1 className="font-display text-2xl font-semibold">Rooms & housekeeping</h1>
        <p className="text-sm text-muted">Tap a status to update it. Out of order needs a reason. Checking a guest out marks the room dirty automatically.</p>
      </div>

      <div className="flex flex-wrap gap-2">
        {(['all', ...ORDER] as const).map((s) => (
          <button key={s} onClick={() => setFilter(s)}
            className={clsx('flex items-center gap-2 rounded-full px-3 py-1.5 text-sm ring-1 ring-inset transition', filter === s ? 'bg-ink text-white ring-ink' : 'bg-white text-ink ring-line hover:ring-mist-300')}>
            {s !== 'all' && <span className={clsx('size-2 rounded-full', HK_META[s].dot)} />}
            {s === 'all' ? 'All rooms' : HK_META[s].label}
            <span className={clsx('tabular-nums', filter === s ? 'text-white/70' : 'text-muted')}>{s === 'all' ? ROOMS.length : count(s)}</span>
          </button>
        ))}
      </div>

      {floors.filter((f) => ROOMS.some((r) => r.floor === f && shown(r))).map((f) => (
        <section key={f}>
          <h2 className="mb-3 text-xs font-medium uppercase tracking-wider text-muted">Floor {f}</h2>
          <div className="grid grid-cols-[repeat(auto-fill,minmax(230px,1fr))] gap-3">
            {ROOMS.filter((r) => r.floor === f && shown(r)).map((room) => {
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
                          if (s === hk) return
                          if (s === 'out_of_order') return setOooFor(room.id)
                          setOooFor(null)
                          store.setHousekeeping(room.id, s, hk === 'out_of_order' ? 'Back in service' : undefined)
                          toast({ tone: 'success', title: `Room ${room.number} → ${HK_META[s].label}` })
                        }}
                        className={clsx('flex flex-col items-center gap-1 rounded-md py-1.5 text-[10px] font-medium transition', hk === s ? 'bg-white text-ink shadow-sm' : 'text-muted hover:text-ink')}
                      >
                        <span className={clsx('size-2 rounded-full', HK_META[s].dot, hk !== s && 'opacity-40')} />
                        {s === 'out_of_order' ? 'OOO' : HK_META[s].label}
                      </button>
                    ))}
                  </div>
                  {hk === 'out_of_order' && store.oooReasons[room.id] && (
                    <p className="mt-2 flex items-start gap-1.5 rounded-lg bg-rose-50 px-2.5 py-1.5 text-xs text-rose-800"><Wrench className="mt-px size-3.5 shrink-0" /> {store.oooReasons[room.id]}</p>
                  )}
                  {oooFor === room.id && <OooForm room={room} occupied={!!current} hasNext={!!next} onDone={() => setOooFor(null)} />}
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
                    <button onClick={() => setHistoryFor(historyFor === room.id ? null : room.id)} className="flex items-center gap-1 text-muted hover:text-ink">
                      <History className="size-3.5" /> {historyFor === room.id ? 'Hide history' : 'Status history'}
                    </button>
                    {historyFor === room.id && <RoomHistory roomId={room.id} />}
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

function OooForm({ room, occupied, hasNext, onDone }: { room: Room; occupied: boolean; hasNext: boolean; onDone: () => void }) {
  const store = useStore()
  const toast = useToast()
  const [preset, setPreset] = useState('')
  const [detail, setDetail] = useState('')
  const reason = [preset, detail.trim()].filter(Boolean).join(': ')
  const ok = detail.trim().length >= 4
  return (
    <div className="pop-in mt-3 rounded-xl border border-rose-200 bg-rose-50/60 p-3">
      <p className="text-xs font-semibold text-rose-800">Take room {room.number} out of order</p>
      <div className="mt-2 flex flex-wrap gap-1">
        {OOO_REASONS.map((r) => (
          <button key={r} onClick={() => setPreset(preset === r ? '' : r)} className={clsx('rounded-full px-2 py-0.5 text-[11px] font-medium ring-1 ring-inset', preset === r ? 'bg-rose-100 text-rose-800 ring-rose-300' : 'bg-white text-muted ring-line')}>{r}</button>
        ))}
      </div>
      <Input autoFocus className="mt-2 h-9" value={detail} onChange={(e) => setDetail(e.target.value)} placeholder="What’s wrong? (required)" onKeyDown={(e) => e.key === 'Enter' && ok && submit()} />
      {(occupied || hasNext) && (
        <p className="mt-2 text-[11px] text-rose-700">
          {occupied ? 'A guest is in this room. Move them before work starts. ' : ''}
          {hasNext ? 'It has an upcoming booking that will need another room.' : ''}
        </p>
      )}
      <div className="mt-2 flex gap-2">
        <Button size="sm" variant="danger" disabled={!ok} onClick={submit}>Mark out of order</Button>
        <Button size="sm" variant="ghost" onClick={onDone}>Cancel</Button>
      </div>
    </div>
  )
  function submit() {
    store.setHousekeeping(room.id, 'out_of_order', reason)
    toast({ tone: 'warning', title: `Room ${room.number} is out of order`, body: reason })
    onDone()
  }
}

function RoomHistory({ roomId }: { roomId: string }) {
  const store = useStore()
  const events = store.hkLog.filter((e) => e.roomId === roomId).slice(0, 6)
  if (!events.length) return <p className="pl-5 text-muted">No changes recorded yet today.</p>
  return (
    <ul className="mt-1 space-y-1 border-l-2 border-mist-100 pl-3">
      {events.map((e) => (
        <li key={e.id}>
          <span className="font-medium">{HK_META[e.from].label} → {HK_META[e.to].label}</span>
          {e.reason && <span className="text-muted"> · {e.reason}</span>}
          <span className="block text-[10px] text-muted">{e.by} · {format(parseISO(e.at), 'MMM d, h:mm a')}</span>
        </li>
      ))}
    </ul>
  )
}
