import clsx from 'clsx'
import { addDays, parseISO } from 'date-fns'
import { X } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { Button, Field, Input, Select, TypeSwatch } from '../components/ui'
import { useToast } from '../components/Toast'
import { ROOM_TYPES } from '../data/hotel'
import { isActive } from '../data/seed'
import { fmtDate, fmtMoney, toISO } from '../lib/format'
import { nightlyRate, rackRate } from '../lib/pricing'
import { useStore } from '../store'
import type { RoomTypeId } from '../types'

const REASONS = ['Local event / high demand', 'Low demand, filling rooms', 'Matching a competitor', 'Group or contracted rate', 'Correcting a mistake']

export function RateEditor({ typeId: initialType, date, onClose }: { typeId: RoomTypeId; date: string; onClose: () => void }) {
  const store = useStore()
  const toast = useToast()
  const [typeId, setTypeId] = useState<RoomTypeId>(initialType)
  const [from, setFrom] = useState(date)
  const [to, setTo] = useState(date)
  const current = nightlyRate(typeId, parseISO(from)).rate
  const [rate, setRate] = useState(String(current))
  const [preset, setPreset] = useState('')
  const [detail, setDetail] = useState('')
  const [tried, setTried] = useState(false)

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  const dates = useMemo(() => {
    const out: string[] = []
    if (to < from) return out
    for (let d = parseISO(from); toISO(d) <= to && out.length < 62; d = addDays(d, 1)) out.push(toISO(d))
    return out
  }, [from, to])

  const value = Number(rate)
  const reason = [preset, detail.trim()].filter(Boolean).join(' · ')
  const errors: Record<'dates' | 'rate' | 'reason', string | false> = {
    dates: !dates.length ? 'The last night must be on or after the first' : from < store.today ? 'Past nights can’t be repriced' : false,
    rate: !(value > 0) ? 'Enter a nightly rate' : value < 40 ? 'That’s below the $40 floor. Ask revenue to approve.' : false,
    reason: !preset && !detail.trim() ? 'Say why you’re changing the rate' : preset === 'Other' && detail.trim().length < 6 ? 'Add a few words of detail' : false,
  }
  const valid = !errors.dates && !errors.rate && !errors.reason
  const locked = store.reservations.filter((r) => r.roomTypeId === typeId && isActive(r) && r.status !== 'checked_out' && dates.some((d) => d >= r.checkIn && d < r.checkOut)).length
  const rack = dates.length ? rackRate(typeId, parseISO(dates[0])).rate : 0

  const save = () => {
    setTried(true)
    if (!valid) return
    store.setRate(typeId, dates, Math.round(value * 100) / 100, reason)
    toast({ tone: 'success', title: 'Rate updated', body: `${ROOM_TYPES[typeId].name} · ${dates.length} night${dates.length > 1 ? 's' : ''} at ${fmtMoney(value)}${locked ? ` · ${locked} existing booking${locked > 1 ? 's' : ''} keep their price` : ''}` })
    onClose()
  }

  return (
    <div className="fade-in fixed inset-0 z-50 flex items-end justify-center bg-ink/30 backdrop-blur-[2px] sm:items-center sm:p-4" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="pop-in w-full max-w-lg rounded-t-3xl bg-white p-5 shadow-2xl sm:rounded-3xl sm:p-6">
        <div className="flex items-start gap-3">
          <TypeSwatch typeId={typeId} className="size-10 rounded-xl" />
          <div className="flex-1">
            <h2 className="font-display text-xl font-semibold">Change rate</h2>
            <p className="text-sm text-muted">Flexible rate per night. Other plans follow automatically (Advance Saver −10%, B&amp;B adds breakfast).</p>
          </div>
          <button onClick={onClose} className="rounded-lg p-2 text-muted hover:bg-mist-50" aria-label="Close"><X className="size-5" /></button>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-4">
          <Field label="Room type" className="col-span-2">
            <Select value={typeId} onChange={(e) => setTypeId(e.target.value as RoomTypeId)}>
              {Object.values(ROOM_TYPES).map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
            </Select>
          </Field>
          <Field label="First night" error={tried && errors.dates}>
            <Input type="date" min={store.today} value={from} onChange={(e) => { setFrom(e.target.value); if (e.target.value > to) setTo(e.target.value) }} />
          </Field>
          <Field label="Last night">
            <Input type="date" min={from} value={to} onChange={(e) => setTo(e.target.value)} />
          </Field>
          <Field label="New rate" className="col-span-2" error={tried && errors.rate} hint={`Now ${fmtMoney(current)} · published rate ${fmtMoney(rack)}${dates.length > 1 ? ' (first night)' : ''}`}>
            <div className="flex gap-2">
              <div className="relative flex-1">
                <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted">$</span>
                <Input inputMode="decimal" value={rate} onChange={(e) => setRate(e.target.value.replace(/[^\d.]/g, ''))} className="pl-7 tabular-nums" />
              </div>
              {[-10, 10].map((pct) => (
                <Button key={pct} type="button" size="md" onClick={() => setRate(String(Math.round(current * (1 + pct / 100))))}>{pct > 0 ? '+' : '−'}{Math.abs(pct)}%</Button>
              ))}
              <Button type="button" variant="ghost" onClick={() => setRate(String(rack))}>Reset</Button>
            </div>
          </Field>
          <Field label="Reason (required)" className="col-span-2" error={tried && errors.reason}>
            <div className="flex flex-wrap gap-1.5">
              {[...REASONS, 'Other'].map((r) => (
                <button key={r} type="button" onClick={() => setPreset(preset === r ? '' : r)}
                  className={clsx('rounded-full px-2.5 py-1 text-xs font-medium ring-1 ring-inset transition', preset === r ? 'bg-mist-100 text-mist-800 ring-mist-300' : 'bg-white text-muted ring-line hover:text-ink')}>
                  {r}
                </button>
              ))}
            </div>
            <Input className="mt-2" value={detail} onChange={(e) => setDetail(e.target.value)} placeholder={preset === 'Other' ? 'What’s going on?' : 'Details (optional), e.g. “Wooden Boat Festival weekend”'} />
          </Field>
        </div>

        <div className="mt-4 rounded-xl bg-paper px-3.5 py-2.5 text-sm">
          {dates.length > 0 ? (
            <>
              <b>{dates.length}</b> night{dates.length > 1 ? 's' : ''}, {fmtDate(dates[0], 'MMM d')}{dates.length > 1 && ` – ${fmtDate(dates[dates.length - 1], 'MMM d')}`}.{' '}
              {locked > 0 ? <>{locked} existing booking{locked > 1 ? 's' : ''} keep the price they were quoted.</> : 'No existing bookings are affected.'}
            </>
          ) : 'Pick the nights to change.'}
        </div>

        <div className="mt-5 flex justify-end gap-2">
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Button variant="primary" onClick={save}>Save rate</Button>
        </div>
      </div>
    </div>
  )
}
