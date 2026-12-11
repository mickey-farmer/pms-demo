import clsx from 'clsx'
import { addDays, format, parseISO } from 'date-fns'
import { ChevronLeft, ChevronRight, History, Pencil } from 'lucide-react'
import { useState } from 'react'
import { Button, Card, TypeSwatch } from '../components/ui'
import { ROOM_TYPES } from '../data/hotel'
import { fmtDate, fmtMoney, toISO } from '../lib/format'
import { typeAvailability } from '../lib/ops'
import { nightlyRate } from '../lib/pricing'
import { useStore } from '../store'
import type { RoomTypeId } from '../types'

export function RatesPage({ onEdit }: { onEdit: (typeId: RoomTypeId, iso: string) => void }) {
  const store = useStore()
  const [offset, setOffset] = useState(0)
  const start = addDays(parseISO(store.today), offset)
  const days = Array.from({ length: 14 }, (_, i) => addDays(start, i))
  const types = Object.values(ROOM_TYPES)

  return (
    <div className="space-y-6 px-4 py-5 sm:px-8 sm:py-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-semibold">Rates</h1>
          <p className="text-sm text-muted">Flexible rate per night. Tap a night to change it; every change needs a reason and is logged below.</p>
        </div>
        <div className="flex items-center gap-2">
          <Button size="sm" disabled={offset === 0} onClick={() => setOffset(Math.max(0, offset - 7))} aria-label="Earlier"><ChevronLeft className="size-4" /></Button>
          <Button size="sm" onClick={() => setOffset(0)}>Today</Button>
          <Button size="sm" onClick={() => setOffset(offset + 7)} aria-label="Later"><ChevronRight className="size-4" /></Button>
          <Button size="sm" variant="primary" onClick={() => onEdit('KG', toISO(start))}><Pencil className="size-3.5" /> Change rates</Button>
        </div>
      </div>

      <Card className="overflow-x-auto">
        <table className="w-full min-w-[900px] text-sm">
          <thead>
            <tr className="border-b border-line text-xs text-muted">
              <th className="sticky left-0 z-10 bg-white px-4 py-2.5 text-left font-medium">Room type</th>
              {days.map((d) => {
                const wk = d.getDay() === 5 || d.getDay() === 6
                return (
                  <th key={toISO(d)} className={clsx('px-1 py-2 text-center font-medium', wk && 'bg-mist-50/60')}>
                    <span className="block uppercase">{format(d, 'EEE')}</span>
                    <span className={clsx('text-sm', toISO(d) === store.today ? 'font-semibold text-sage-700' : 'text-ink')}>{format(d, 'd')}</span>
                  </th>
                )
              })}
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {types.map((t) => (
              <tr key={t.id}>
                <td className="sticky left-0 z-10 bg-white px-4 py-2">
                  <div className="flex items-center gap-2">
                    <TypeSwatch typeId={t.id} />
                    <div className="leading-tight">
                      <p className="font-medium">{t.name}</p>
                      <p className="text-xs text-muted">from {fmtMoney(t.baseRate)}</p>
                    </div>
                  </div>
                </td>
                {days.map((d) => {
                  const iso = toISO(d)
                  const nr = nightlyRate(t.id, d)
                  const free = typeAvailability(store.reservations, store.housekeeping, t.id, iso, toISO(addDays(d, 1)))
                  const wk = d.getDay() === 5 || d.getDay() === 6
                  return (
                    <td key={iso} className={clsx('p-1', wk && 'bg-mist-50/40')}>
                      <button
                        onClick={() => onEdit(t.id, iso)}
                        className={clsx('w-full rounded-lg px-1 py-1.5 text-center transition hover:bg-mist-100', nr.overridden && 'bg-mist-100/70 ring-1 ring-inset ring-mist-300')}
                        title={nr.overridden ? 'Changed manually' : 'Published rate'}
                      >
                        <span className={clsx('block font-semibold tabular-nums', nr.overridden && 'text-mist-800')}>${Math.round(nr.rate)}</span>
                        <span className={clsx('block text-[10px] tabular-nums', free === 0 ? 'text-rose-600' : 'text-muted')}>{free === 0 ? 'full' : `${free} left`}</span>
                      </button>
                    </td>
                  )
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
      <p className="-mt-3 text-xs text-muted"><span className="mr-1 inline-block size-2.5 rounded-sm bg-mist-100 ring-1 ring-mist-300" /> Changed manually. Weekend nights include the +15% uplift unless overridden.</p>

      <Card className="p-5">
        <h2 className="flex items-center gap-2 font-semibold"><History className="size-4 text-mist-600" /> Change history</h2>
        {store.rateLog.length === 0 ? (
          <p className="mt-2 text-sm text-muted">No manual changes yet. Published rates are in effect everywhere.</p>
        ) : (
          <ul className="mt-3 divide-y divide-line">
            {store.rateLog.map((c) => {
              const same = c.from.every((f) => f === c.from[0])
              return (
                <li key={c.id} className="flex flex-wrap items-start gap-x-4 gap-y-1 py-3 text-sm">
                  <TypeSwatch typeId={c.typeId} className="mt-1" />
                  <div className="min-w-0 flex-1">
                    <p className="font-medium">
                      {ROOM_TYPES[c.typeId].name} · {fmtDate(c.dates[0], 'MMM d')}{c.dates.length > 1 && ` – ${fmtDate(c.dates[c.dates.length - 1], 'MMM d')}`}
                      <span className="ml-2 tabular-nums text-muted">{same ? fmtMoney(c.from[0]) : 'mixed'} → </span>
                      <span className="tabular-nums text-mist-800">{fmtMoney(c.to)}</span>
                    </p>
                    <p className="text-muted">“{c.reason}”</p>
                  </div>
                  <p className="text-xs text-muted">{c.by} · {format(parseISO(c.at), 'MMM d, h:mm a')}</p>
                </li>
              )
            })}
          </ul>
        )}
      </Card>
    </div>
  )
}
