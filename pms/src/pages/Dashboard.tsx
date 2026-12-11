import clsx from 'clsx'
import { addDays, format, parseISO } from 'date-fns'
import { ArrowDownRight, ArrowUpRight, BedDouble, DoorClosed, DoorOpen, Sparkles, Star, TrendingUp } from 'lucide-react'
import { HOTEL, ROOMS, ROOM_BY_ID } from '../data/hotel'
import { isActive } from '../data/seed'
import { fmtMoney, fmtMoney0, toISO } from '../lib/format'
import { balance, quoteFor } from '../lib/pricing'
import { useStore } from '../store'
import { Avatar, Button, Card, HkChip, StatusChip } from '../components/ui'
import type { Reservation } from '../types'

export function Dashboard({ onOpen, onNav }: { onOpen: (id: string) => void; onNav: (v: 'calendar' | 'rooms' | 'reservations') => void }) {
  const store = useStore()
  const t = store.today
  const active = store.reservations.filter(isActive)
  const sellable = ROOMS.filter((r) => store.housekeeping[r.id] !== 'out_of_order').length

  const inHouseOn = (iso: string) => active.filter((r) => r.checkIn <= iso && r.checkOut > iso)
  const tonight = inHouseOn(t)
  const occ = tonight.length / sellable
  const nightRevenue = (iso: string) =>
    inHouseOn(iso).reduce((s, r) => s + (quoteFor(r).nights.find((n) => n.date === iso)?.rate ?? 0), 0)
  const revTonight = nightRevenue(t)
  const adr = tonight.length ? revTonight / tonight.length : 0
  const revpar = revTonight / sellable

  const yesterday = toISO(addDays(parseISO(t), -1))
  const occY = inHouseOn(yesterday).length / sellable

  const arrivals = active.filter((r) => r.checkIn === t).sort((a, b) => Number(a.status === 'checked_in') - Number(b.status === 'checked_in'))
  const departures = active.filter((r) => r.checkOut === t).sort((a, b) => Number(a.status === 'checked_out') - Number(b.status === 'checked_out'))
  const dirty = ROOMS.filter((r) => store.housekeeping[r.id] === 'dirty')

  const forecast = Array.from({ length: 14 }, (_, i) => {
    const iso = toISO(addDays(parseISO(t), i))
    return { iso, occ: inHouseOn(iso).length / sellable, rev: nightRevenue(iso) }
  })
  const pickup7 = store.reservations.filter((r) => r.createdAt >= toISO(addDays(parseISO(t), -7)) && isActive(r))

  const hour = new Date().getHours()
  const greeting = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening'

  return (
    <div className="space-y-6 px-4 py-5 sm:px-8 sm:py-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-sm text-muted">{format(parseISO(t), 'EEEE, MMMM d')}</p>
          <h1 className="font-display text-3xl font-semibold">{greeting} 👋</h1>
          <p className="mt-1 text-sm text-muted">
            {arrivals.filter((a) => a.status === 'confirmed').length} arrivals still to check in, {departures.filter((d) => d.status === 'checked_in').length} departures due by {HOTEL.checkOutTime}.
          </p>
        </div>
        <Button onClick={() => onNav('calendar')}>Open calendar</Button>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <Kpi label="Occupancy tonight" value={`${Math.round(occ * 100)}%`} sub={`${tonight.length} of ${sellable} rooms`} delta={occ - occY} accent="sage" />
        <Kpi label="ADR" value={fmtMoney(adr)} sub="Average daily rate" accent="mist" />
        <Kpi label="RevPAR" value={fmtMoney(revpar)} sub="Revenue per available room" accent="mist" />
        <Kpi label="Booked in last 7 days" value={String(pickup7.length)} sub={fmtMoney0(pickup7.reduce((s, r) => s + quoteFor(r).total, 0)) + ' total value'} accent="sage" />
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
        <Card className="p-5">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="font-semibold">Next 14 days</h2>
              <p className="text-xs text-muted">On-the-books occupancy and room revenue</p>
            </div>
            <TrendingUp className="size-5 text-sage-500" />
          </div>
          <div className="flex h-44 items-end gap-1.5">
            {forecast.map((f, i) => {
              const d = parseISO(f.iso)
              const wk = d.getDay() === 5 || d.getDay() === 6
              return (
                <div key={f.iso} className="group relative flex h-full flex-1 flex-col items-center justify-end">
                  <div className="pointer-events-none absolute -top-2 z-10 hidden -translate-y-full whitespace-nowrap rounded-lg bg-ink px-2.5 py-1.5 text-xs text-white shadow-lg group-hover:block">
                    <p className="font-medium">{format(d, 'EEE MMM d')}</p>
                    <p className="text-white/70">{Math.round(f.occ * 100)}% · {fmtMoney0(f.rev)}</p>
                  </div>
                  <div
                    className={clsx('w-full rounded-t-md transition-all group-hover:opacity-80', i === 0 ? 'bg-sage-500' : wk ? 'bg-mist-400' : 'bg-mist-300')}
                    style={{ height: `${Math.max(4, f.occ * 100)}%` }}
                  />
                  <span className={clsx('mt-1.5 text-[10px] tabular-nums', i === 0 ? 'font-semibold text-sage-700' : 'text-muted')}>{format(d, 'd')}</span>
                </div>
              )
            })}
          </div>
        </Card>

        <Card className="p-5">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-semibold">Housekeeping</h2>
            <button onClick={() => onNav('rooms')} className="text-xs font-medium text-mist-700 hover:underline">All rooms →</button>
          </div>
          <div className="grid grid-cols-2 gap-2 text-center sm:grid-cols-4 lg:grid-cols-2 2xl:grid-cols-4">
            {(['inspected', 'clean', 'dirty', 'out_of_order'] as const).map((s) => (
              <div key={s} className="rounded-xl bg-paper p-2.5">
                <p className="text-xl font-semibold tabular-nums">{ROOMS.filter((r) => store.housekeeping[r.id] === s).length}</p>
                <div className="mt-1"><HkChip s={s} /></div>
              </div>
            ))}
          </div>
          <p className="mt-4 text-xs font-medium uppercase tracking-wider text-muted">Needs cleaning</p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {dirty.length === 0 ? <p className="text-sm text-muted">All caught up ✨</p> : dirty.map((r) => (
              <span key={r.id} className="rounded-lg border border-amber-200 bg-amber-50 px-2 py-1 text-xs font-semibold text-amber-800">{r.number}</span>
            ))}
          </div>
        </Card>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <MovementList title="Arrivals" icon={DoorOpen} items={arrivals} onOpen={onOpen} empty="No arrivals today." doneStatus="checked_in" />
        <MovementList title="Departures" icon={DoorClosed} items={departures} onOpen={onOpen} empty="No departures today." doneStatus="checked_out" />
      </div>

      <Card className="flex flex-wrap items-center gap-4 border-sage-200 bg-gradient-to-r from-sage-50 to-mist-50 p-5">
        <span className="flex size-10 items-center justify-center rounded-xl bg-white text-sage-600 shadow-sm"><Sparkles className="size-5" /></span>
        <div className="min-w-0 flex-1 basis-56">
          <p className="font-semibold">New here? The Front Desk Academy has you covered.</p>
          <p className="text-sm text-muted">Short, role-based lessons on reservations, check-in and folios, built from the same docs as this system.</p>
        </div>
        <a href={academyUrl()} className="rounded-full bg-white px-3 py-1.5 text-xs font-medium text-sage-700 shadow-sm transition hover:bg-sage-600 hover:text-white">Start learning →</a>
      </Card>
    </div>
  )
}

/** Where the Academy lives: its dev/preview port locally, a sibling folder when deployed. */
function academyUrl() {
  const fromEnv = import.meta.env.VITE_LMS_URL as string | undefined
  if (fromEnv) return fromEnv
  if (location.port === '5173') return 'http://localhost:5174/'
  if (location.port === '4173') return 'http://localhost:4174/'
  return '../lms/'
}

function Kpi({ label, value, sub, delta, accent }: { label: string; value: string; sub: string; delta?: number; accent: 'sage' | 'mist' }) {
  return (
    <Card className="relative overflow-hidden p-4 sm:p-5">
      <div className={clsx('absolute -right-6 -top-6 size-20 rounded-full', accent === 'sage' ? 'bg-sage-50' : 'bg-mist-50')} />
      <p className="relative text-sm text-muted">{label}</p>
      <p className="relative mt-1 text-xl font-semibold tabular-nums sm:text-2xl">{value}</p>
      <div className="relative mt-1 flex items-center gap-2 text-xs text-muted">
        {delta !== undefined && Math.abs(delta) > 0.001 && (
          <span className={clsx('inline-flex items-center font-medium', delta > 0 ? 'text-sage-700' : 'text-rose-600')}>
            {delta > 0 ? <ArrowUpRight className="size-3.5" /> : <ArrowDownRight className="size-3.5" />}
            {Math.abs(Math.round(delta * 100))} pts
          </span>
        )}
        {sub}
      </div>
    </Card>
  )
}

function MovementList({ title, icon: Icon, items, onOpen, empty, doneStatus }: { title: string; icon: typeof DoorOpen; items: Reservation[]; onOpen: (id: string) => void; empty: string; doneStatus: Reservation['status'] }) {
  const done = items.filter((i) => i.status === doneStatus).length
  return (
    <Card className="p-5">
      <div className="mb-3 flex items-center gap-2">
        <Icon className="size-5 text-mist-600" />
        <h2 className="font-semibold">{title}</h2>
        <span className="ml-auto text-xs text-muted tabular-nums">{done}/{items.length} done</span>
      </div>
      <div className="mb-3 h-1.5 overflow-hidden rounded-full bg-mist-50">
        <div className="h-full rounded-full bg-sage-400 transition-all" style={{ width: items.length ? `${(done / items.length) * 100}%` : 0 }} />
      </div>
      {items.length === 0 ? (
        <p className="py-6 text-center text-sm text-muted">{empty}</p>
      ) : (
        <ul className="-mx-2 max-h-72 space-y-0.5 overflow-y-auto">
          {items.map((r) => (
            <li key={r.id}>
              <button onClick={() => onOpen(r.id)} className={clsx('flex w-full items-center gap-3 rounded-xl px-2 py-2 text-left hover:bg-paper', r.status === doneStatus && 'opacity-60')}>
                <Avatar first={r.guest.firstName} last={r.guest.lastName} />
                <div className="min-w-0 flex-1">
                  <p className="flex items-center gap-1.5 truncate text-sm font-medium">
                    {r.guest.firstName} {r.guest.lastName}
                    {r.guest.vip && <Star className="size-3 fill-amber-400 text-amber-500" />}
                    {r.guest.pronouns && <span className="text-xs font-normal text-muted">{r.guest.pronouns}</span>}
                  </p>
                  <p className="flex items-center gap-1 text-xs text-muted"><BedDouble className="size-3" /> {r.roomId ? ROOM_BY_ID[r.roomId].number : 'No room yet'} · {r.source}{balance(r) > 0.005 && ` · ${fmtMoney(balance(r))} due`}</p>
                </div>
                <StatusChip status={r.status} />
              </button>
            </li>
          ))}
        </ul>
      )}
    </Card>
  )
}

