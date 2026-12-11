import clsx from 'clsx'
import { Download, Search, Star } from 'lucide-react'
import { useMemo, useState } from 'react'
import { ROOM_BY_ID, ROOM_TYPES } from '../data/hotel'
import { fmtDate, fmtMoney } from '../lib/format'
import { balance, nightCount, quoteFor } from '../lib/pricing'
import { useStore } from '../store'
import { Avatar, Button, Card, Input, StatusChip } from '../components/ui'
import type { Reservation } from '../types'

const TABS = [
  { id: 'upcoming', label: 'Upcoming' },
  { id: 'inhouse', label: 'In house' },
  { id: 'past', label: 'Departed' },
  { id: 'cancelled', label: 'Cancelled' },
  { id: 'all', label: 'All' },
] as const
type Tab = (typeof TABS)[number]['id']

export function ReservationsPage({ onOpen }: { onOpen: (id: string) => void }) {
  const store = useStore()
  const [tab, setTab] = useState<Tab>('upcoming')
  const [q, setQ] = useState('')

  const match = (r: Reservation, t: Tab) =>
    t === 'all' ||
    (t === 'upcoming' && r.status === 'confirmed') ||
    (t === 'inhouse' && r.status === 'checked_in') ||
    (t === 'past' && r.status === 'checked_out') ||
    (t === 'cancelled' && r.status === 'cancelled')

  const rows = useMemo(() => {
    const needle = q.trim().toLowerCase()
    return store.reservations
      .filter((r) => match(r, tab))
      .filter((r) =>
        !needle ||
        `${r.guest.firstName} ${r.guest.lastName} ${r.code} ${ROOM_BY_ID[r.roomId].number} ${r.guest.email} ${r.source}`.toLowerCase().includes(needle),
      )
      .sort((a, b) => (tab === 'past' ? b.checkIn.localeCompare(a.checkIn) : a.checkIn.localeCompare(b.checkIn)))
  }, [store.reservations, tab, q])

  function exportCsv() {
    const head = ['Code', 'Guest', 'Pronouns', 'Email', 'Room', 'Type', 'Arrival', 'Departure', 'Nights', 'Status', 'Source', 'Total', 'Balance']
    const lines = rows.map((r) => [
      r.code, `${r.guest.firstName} ${r.guest.lastName}`, r.guest.pronouns, r.guest.email, ROOM_BY_ID[r.roomId].number, ROOM_TYPES[r.roomTypeId].name,
      r.checkIn, r.checkOut, nightCount(r.checkIn, r.checkOut), r.status, r.source, quoteFor(r).total.toFixed(2), balance(r).toFixed(2),
    ].map((v) => `"${String(v).replace(/"/g, '""')}"`).join(','))
    const blob = new Blob([[head.join(','), ...lines].join('\n')], { type: 'text/csv' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `reservations-${tab}-${store.today}.csv`
    a.click()
  }

  return (
    <div className="space-y-5 px-8 py-6">
      <div className="flex items-end justify-between">
        <div>
          <h1 className="font-display text-2xl font-semibold">Reservations</h1>
          <p className="text-sm text-muted">{rows.length} shown</p>
        </div>
        <Button onClick={exportCsv}><Download className="size-4" /> Export CSV</Button>
      </div>
      <div className="flex items-center gap-3">
        <div className="flex rounded-lg border border-line bg-white p-0.5">
          {TABS.map((t) => (
            <button key={t.id} onClick={() => setTab(t.id)} className={clsx('rounded-md px-3 py-1.5 text-sm', tab === t.id ? 'bg-mist-100 font-medium text-mist-800' : 'text-muted hover:text-ink')}>
              {t.label}
              <span className="ml-1.5 text-xs tabular-nums opacity-60">{store.reservations.filter((r) => match(r, t.id)).length}</span>
            </button>
          ))}
        </div>
        <div className="relative ml-auto w-80">
          <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Guest, code, room, email…" className="pl-9" />
        </div>
      </div>

      <Card className="overflow-hidden">
        <table className="w-full text-sm">
          <thead className="border-b border-line bg-paper/70 text-left text-xs text-muted">
            <tr>
              <th className="px-4 py-3 font-medium">Guest</th>
              <th className="px-4 py-3 font-medium">Code</th>
              <th className="px-4 py-3 font-medium">Room</th>
              <th className="px-4 py-3 font-medium">Stay</th>
              <th className="px-4 py-3 font-medium">Status</th>
              <th className="px-4 py-3 font-medium">Source</th>
              <th className="px-4 py-3 text-right font-medium">Total</th>
              <th className="px-4 py-3 text-right font-medium">Balance</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {rows.slice(0, 200).map((r) => {
              const bal = balance(r)
              return (
                <tr key={r.id} onClick={() => onOpen(r.id)} className="cursor-pointer hover:bg-mist-50/50">
                  <td className="px-4 py-2.5">
                    <div className="flex items-center gap-3">
                      <Avatar first={r.guest.firstName} last={r.guest.lastName} className="size-8 text-xs" />
                      <div>
                        <p className="flex items-center gap-1 font-medium">{r.guest.firstName} {r.guest.lastName}{r.guest.vip && <Star className="size-3 fill-amber-400 text-amber-500" />}</p>
                        <p className="text-xs text-muted">{r.guest.pronouns || '—'}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-2.5 font-mono text-xs">{r.code}</td>
                  <td className="px-4 py-2.5">
                    <p className="font-medium tabular-nums">{ROOM_BY_ID[r.roomId].number}</p>
                    <p className="text-xs text-muted">{ROOM_TYPES[r.roomTypeId].name}</p>
                  </td>
                  <td className="px-4 py-2.5">
                    <p>{fmtDate(r.checkIn, 'MMM d')} – {fmtDate(r.checkOut, 'MMM d')}</p>
                    <p className="text-xs text-muted">{nightCount(r.checkIn, r.checkOut)} nights</p>
                  </td>
                  <td className="px-4 py-2.5"><StatusChip status={r.status} /></td>
                  <td className="px-4 py-2.5 text-muted">{r.source}</td>
                  <td className="px-4 py-2.5 text-right tabular-nums">{fmtMoney(quoteFor(r).total)}</td>
                  <td className={clsx('px-4 py-2.5 text-right font-medium tabular-nums', bal > 0.005 ? 'text-amber-700' : 'text-sage-700')}>{bal > 0.005 ? fmtMoney(bal) : 'Paid'}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
        {rows.length === 0 && <p className="py-12 text-center text-sm text-muted">Nothing matches that search.</p>}
      </Card>
    </div>
  )
}
