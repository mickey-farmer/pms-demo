import clsx from 'clsx'
import { addDays, differenceInCalendarDays, format, isSameDay, parseISO } from 'date-fns'
import { ChevronLeft, ChevronRight, MousePointerClick, Star } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { ROOMS, ROOM_TYPES } from '../data/hotel'
import { isActive, roomIsFree } from '../data/seed'
import { toISO } from '../lib/format'
import { nightlyRate } from '../lib/pricing'
import { useStore } from '../store'
import { useToast } from '../components/Toast'
import { Button, HK_META, STATUS_META, TypeSwatch } from '../components/ui'
import type { BookingDraft } from '../features/NewReservation'
import type { Reservation, RoomTypeId } from '../types'
import { typeAvailability, unassignedLanes } from '../lib/ops'

const ROW_H = 44

/** Room-label column width: narrower on phones so more nights fit on screen. */
function useLabelWidth() {
  const q = '(min-width: 640px)'
  const [wide, setWide] = useState(() => window.matchMedia(q).matches)
  useEffect(() => {
    const m = window.matchMedia(q)
    const on = () => setWide(m.matches)
    m.addEventListener('change', on)
    return () => m.removeEventListener('change', on)
  }, [])
  return wide ? 176 : 96
}

export function CalendarPage({ onBook, onOpen, onEditRate, focusDate }: { onBook: (d: BookingDraft) => void; onOpen: (id: string) => void; onEditRate?: (typeId: RoomTypeId, iso: string) => void; focusDate?: string }) {
  const store = useStore()
  const toast = useToast()
  const today = parseISO(store.today)
  const [span, setSpan] = useState<14 | 30>(14)
  const [start, setStart] = useState(() => addDays(focusDate ? parseISO(focusDate) : today, -2))
  const [showRates, setShowRates] = useState(true)
  const cellW = span === 14 ? 76 : 42
  const labelW = useLabelWidth()

  const days = useMemo(() => Array.from({ length: span }, (_, i) => addDays(start, i)), [start, span])
  const startISO = toISO(start)
  const endISO = toISO(addDays(start, span))

  const visible = useMemo(
    () => store.reservations.filter((r) => isActive(r) && r.checkIn < endISO && r.checkOut > startISO),
    [store.reservations, startISO, endISO],
  )

  const sellable = ROOMS.filter((r) => store.housekeeping[r.id] !== 'out_of_order').length
  const occupancy = days.map((d) => {
    const iso = toISO(d)
    const n = store.reservations.filter((r) => isActive(r) && r.checkIn <= iso && r.checkOut > iso).length
    return Math.round((n / sellable) * 100)
  })

  // ── drag to select a stay
  const [sel, setSel] = useState<{ roomId: string; a: number; b: number } | null>(null)
  const selRef = useRef(sel)
  selRef.current = sel
  useEffect(() => {
    const up = () => {
      const s = selRef.current
      if (!s) return
      setSel(null)
      const lo = Math.min(s.a, s.b)
      const hi = Math.max(s.a, s.b)
      const checkIn = toISO(addDays(start, lo))
      const checkOut = toISO(addDays(start, hi + 1))
      if (checkIn < store.today) {
        toast({ tone: 'warning', title: 'That date has passed', body: 'Choose an arrival of today or later.' })
        return
      }
      if (store.housekeeping[s.roomId] === 'out_of_order') {
        toast({ tone: 'warning', title: 'Room is out of order', body: 'Mark it clean on the Rooms page first.' })
        return
      }
      if (!roomIsFree(store.reservations, s.roomId, checkIn, checkOut)) {
        toast({ tone: 'warning', title: 'Overlaps another booking', body: 'Drag across empty nights only.' })
        return
      }
      const typeId = ROOMS.find((r) => r.id === s.roomId)!.typeId
      if (typeAvailability(store.reservations, store.housekeeping, typeId, checkIn, checkOut) === 0) {
        toast({ tone: 'warning', title: 'Room type is full', body: 'Unassigned bookings already hold every room of this type on those nights.' })
        return
      }
      onBook({ roomId: s.roomId, checkIn, checkOut })
    }
    window.addEventListener('mouseup', up)
    return () => window.removeEventListener('mouseup', up)
  }, [start, store, onBook, toast])

  const renderBar = (r: Reservation, unassigned = false) => {
                        // Bars run from mid-day of arrival to mid-day of departure, like a real tape chart.
                        const from = differenceInCalendarDays(parseISO(r.checkIn), start) + 0.5
                        const to = differenceInCalendarDays(parseISO(r.checkOut), start) + 0.5
                        const left = Math.max(from, 0)
                        const right = Math.min(to, span)
                        if (right <= left) return null
                        const meta = STATUS_META[r.status]
                        return (
                          <button
                            key={r.id}
                            onMouseDown={(e) => e.stopPropagation()}
                            onClick={() => onOpen(r.id)}
                            title={`${r.guest.firstName} ${r.guest.lastName} · ${r.code}`}
                            style={{ left: left * cellW + 2, width: (right - left) * cellW - 4, top: 6, height: ROW_H - 12 }}
                            className={clsx(
                              'absolute z-[5] flex items-center gap-1.5 overflow-hidden whitespace-nowrap border-l-[3px] px-2 text-left text-xs font-medium shadow-sm shadow-ink/5 transition',
                              meta.bar,
                              unassigned && 'border border-l-2 border-dashed border-mist-300',
                              from < 0 ? 'rounded-r-md border-l-0' : 'rounded-md',
                              to > span && 'rounded-r-none',
                            )}
                          >
                            {r.guest.vip && <Star className="size-3 shrink-0 fill-amber-400 text-amber-500" />}
                            <span className="truncate">{r.guest.lastName}{(right - left) * cellW > 120 && `, ${r.guest.firstName}`}</span>
                          </button>
                        )
  }

  const groups = (Object.keys(ROOM_TYPES) as RoomTypeId[]).map((t) => ({ type: ROOM_TYPES[t], rooms: ROOMS.filter((r) => r.typeId === t) }))

  return (
    <div className="flex h-full flex-col">
      <div className="flex flex-wrap items-center gap-3 px-4 pb-4 pt-5 sm:px-8 sm:pt-6">
        <div>
          <h1 className="font-display text-2xl font-semibold">Calendar</h1>
          <p className="text-sm text-muted">{format(start, 'MMM d')} – {format(addDays(start, span - 1), 'MMM d, yyyy')}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2 sm:ml-auto">
          <p className="mr-3 hidden items-center gap-1.5 text-xs text-muted xl:flex">
            <MousePointerClick className="size-3.5" /> Drag across empty nights to book
          </p>
          <label className="mr-2 flex items-center gap-2 text-sm text-muted max-sm:hidden">
            <input type="checkbox" className="accent-mist-600" checked={showRates} onChange={(e) => setShowRates(e.target.checked)} /> Rates
          </label>
          <div className="flex rounded-lg border border-line bg-white p-0.5">
            {([14, 30] as const).map((s) => (
              <button key={s} onClick={() => setSpan(s)} className={clsx('rounded-md px-3 py-1 text-sm', span === s ? 'bg-mist-100 font-medium text-mist-800' : 'text-muted hover:text-ink')}>
                {s === 14 ? '2 weeks' : 'Month'}
              </button>
            ))}
          </div>
          <Button size="sm" onClick={() => setStart(addDays(start, -7))} aria-label="Previous week"><ChevronLeft className="size-4" /></Button>
          <Button size="sm" onClick={() => setStart(addDays(today, -2))}>Today</Button>
          <Button size="sm" onClick={() => setStart(addDays(start, 7))} aria-label="Next week"><ChevronRight className="size-4" /></Button>
        </div>
      </div>

      <div className="mx-4 mb-3 flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-muted sm:mx-8">
        <span className="flex w-full items-center gap-1.5 font-medium text-mist-700 xl:hidden"><MousePointerClick className="size-3.5" /> Tap an empty night to book it</span>
        {(['confirmed', 'checked_in', 'checked_out'] as const).map((s) => (
          <span key={s} className="flex items-center gap-1.5"><span className={clsx('h-2.5 w-5 rounded-sm border-l-[3px]', STATUS_META[s].bar)} /> {STATUS_META[s].label}</span>
        ))}
        <span className="flex items-center gap-1.5"><Star className="size-3 fill-amber-400 text-amber-500" /> VIP</span>
        {(['dirty', 'out_of_order'] as const).map((s) => (
          <span key={s} className="flex items-center gap-1.5"><span className={clsx('size-2 rounded-full', HK_META[s].dot)} /> {HK_META[s].label}</span>
        ))}
      </div>

      <div className="mx-4 mb-4 min-h-[60vh] flex-1 overflow-auto sm:mx-8 sm:mb-8 lg:min-h-0 rounded-2xl border border-line bg-white select-none">
        <div style={{ width: labelW + span * cellW }} className="relative">
          {/* header */}
          <div className="sticky top-0 z-20 flex border-b border-line bg-white/95 backdrop-blur">
            <div className="sticky left-0 z-10 flex w-24 shrink-0 items-end border-r border-line bg-white px-2 sm:w-44 sm:px-4 pb-2 text-xs font-medium text-muted">Room</div>
            {days.map((d, i) => {
              const isToday = isSameDay(d, today)
              const wk = d.getDay() === 5 || d.getDay() === 6
              return (
                <div key={i} style={{ width: cellW }} className={clsx('shrink-0 border-r border-line/60 py-2 text-center', wk && 'bg-mist-50/50', isToday && 'bg-sage-50')}>
                  <p className={clsx('text-[10px] font-medium uppercase tracking-wide', isToday ? 'text-sage-700' : 'text-muted')}>{format(d, span === 14 ? 'EEE' : 'EEEEE')}</p>
                  <p className={clsx('mx-auto mt-0.5 flex size-7 items-center justify-center rounded-full text-sm font-semibold tabular-nums', isToday && 'bg-sage-600 text-white')}>{format(d, 'd')}</p>
                  {(i === 0 || d.getDate() === 1) && <p className="text-[10px] text-muted">{format(d, 'MMM')}</p>}
                </div>
              )
            })}
          </div>

          {/* occupancy */}
          <div className="flex border-b border-line bg-paper/60">
            <div className="sticky left-0 z-10 w-24 shrink-0 border-r border-line bg-paper px-2 sm:w-44 sm:px-4 py-2 text-xs font-medium text-muted">Occupancy</div>
            {occupancy.map((o, i) => (
              <div key={i} style={{ width: cellW }} className="flex shrink-0 flex-col items-center justify-end gap-1 border-r border-line/60 px-1.5 py-1.5">
                <div className="flex h-6 w-full flex-col justify-end overflow-hidden rounded bg-mist-50">
                  <div className={clsx('w-full rounded', o >= 85 ? 'bg-sage-500' : o >= 60 ? 'bg-sage-300' : 'bg-mist-300')} style={{ height: `${o}%` }} />
                </div>
                {span === 14 && <span className="text-[10px] font-medium tabular-nums text-muted">{o}%</span>}
              </div>
            ))}
          </div>

          {groups.map(({ type, rooms }) => (
            <div key={type.id}>
              {/* group header with per-day availability */}
              <div className="flex border-b border-line bg-mist-50/40">
                <div className="sticky left-0 z-10 flex w-24 shrink-0 items-center gap-2 border-r border-line bg-mist-50 px-2 sm:w-44 sm:px-4 py-2">
                  <TypeSwatch typeId={type.id} />
                  <span className="truncate text-xs font-semibold">{type.name}</span>
                </div>
                {days.map((d, i) => {
                  const iso = toISO(d)
                  const free = typeAvailability(store.reservations, store.housekeeping, type.id, iso, toISO(addDays(d, 1)))
                  const nr = nightlyRate(type.id, d)
                  return (
                    <div key={i} style={{ width: cellW }} className="flex shrink-0 flex-col items-center justify-center border-r border-line/60 py-1 text-[10px] leading-tight">
                      <span className={clsx('font-semibold tabular-nums', free === 0 ? 'text-rose-600' : 'text-sage-700')}>{free === 0 ? 'Full' : `${free} left`}</span>
                      {showRates && span === 14 && (
                        <button
                          onClick={() => onEditRate?.(type.id, iso)}
                          title={nr.overridden ? 'Rate changed manually · click to edit' : 'Click to change this rate'}
                          className={clsx('rounded px-1 tabular-nums hover:bg-white hover:text-ink', nr.overridden ? 'font-semibold text-mist-700 underline decoration-dotted' : 'text-muted')}
                        >
                          ${Math.round(nr.rate)}
                        </button>
                      )}
                    </div>
                  )
                })}
              </div>

              {unassignedLanes(visible, type.id).map((lane, li) => (
                <div key={`u${li}`} className="flex border-b border-dashed border-mist-200 bg-mist-50/30" style={{ height: ROW_H }}>
                  <div className="sticky left-0 z-10 flex w-24 shrink-0 items-center gap-1.5 border-r border-line bg-mist-50 px-2 sm:w-44 sm:px-4" title="Booked for this room type; the room is assigned on arrival">
                    <span className="text-[11px] font-medium text-mist-700">Unassigned</span>
                  </div>
                  <div className="relative flex">
                    {days.map((d, i) => <div key={i} style={{ width: cellW }} className={clsx('h-full shrink-0 border-r border-line/40', isSameDay(d, today) && 'bg-sage-50/50')} />)}
                    {lane.map((r) => renderBar(r, true))}
                  </div>
                </div>
              ))}
              {rooms.map((room) => {
                const hk = store.housekeeping[room.id]
                const bars = visible.filter((r) => r.roomId === room.id)
                return (
                  <div key={room.id} className="group/row flex border-b border-line/70" style={{ height: ROW_H }}>
                    <div className="sticky left-0 z-10 flex w-24 shrink-0 items-center gap-2 border-r border-line bg-white px-2 sm:w-44 sm:px-4 group-hover/row:bg-paper">
                      <span className="text-sm font-semibold tabular-nums">{room.number}</span>
                      <span className="hidden truncate text-xs text-muted sm:inline">{room.view}</span>
                      {(hk === 'dirty' || hk === 'out_of_order') && <span title={HK_META[hk].label} className={clsx('ml-auto size-2 shrink-0 rounded-full', HK_META[hk].dot)} />}
                    </div>
                    <div className="relative flex">
                      {days.map((d, i) => {
                        const inSel = sel && sel.roomId === room.id && i >= Math.min(sel.a, sel.b) && i <= Math.max(sel.a, sel.b)
                        const past = toISO(d) < store.today
                        return (
                          <div
                            key={i}
                            style={{ width: cellW }}
                            onMouseDown={() => setSel({ roomId: room.id, a: i, b: i })}
                            onMouseEnter={() => sel && sel.roomId === room.id && setSel({ ...sel, b: i })}
                            className={clsx(
                              'h-full shrink-0 border-r border-line/50 transition-colors',
                              (d.getDay() === 5 || d.getDay() === 6) && 'bg-mist-50/40',
                              isSameDay(d, today) && 'bg-sage-50/70',
                              past ? 'cursor-not-allowed bg-[repeating-linear-gradient(135deg,transparent,transparent_6px,rgba(0,0,0,0.025)_6px,rgba(0,0,0,0.025)_7px)]' : 'cursor-cell hover:bg-mist-100/60',
                              hk === 'out_of_order' && 'bg-rose-50/60',
                              inSel && '!bg-mist-200/70',
                            )}
                          />
                        )
                      })}
                      {bars.map((r) => renderBar(r))}
                    </div>
                  </div>
                )
              })}
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
