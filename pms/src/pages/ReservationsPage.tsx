import clsx from 'clsx'
import { Download, Search, Star } from 'lucide-react'
import { useMemo, useState } from 'react'
import { ROOM_TYPES } from '../data/hotel'
import { fmtDate, fmtMoney } from '../lib/format'
import { balance, nightCount, quoteFor } from '../lib/pricing'
import { useStore } from '../store'
import { Avatar, Button, Card, Input, StatusChip } from '../components/ui'
import type { Reservation } from '../types'
import { roomLabel } from '../lib/ops'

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
        `${r.guest.firstName} ${r.guest.lastName} ${r.code} ${roomLabel(r)} ${r.guest.email} ${r.source}`.toLowerCase().includes(needle),
      )
      .sort((a, b) => (tab === 'past' ? b.checkIn.localeCompare(a.checkIn) : a.checkIn.localeCompare(b.checkIn)))
  }, [store.reservations, tab, q])

  function exportCsv() {
    const head = ['Code', 'Guest', 'Pronouns', 'Email', 'Room', 'Type', 'Arrival', 'Departure', 'Nights', 'Status', 'Source', 'Total', 'Balance']
    const lines = rows.map((r) => [
      r.code, `${r.guest.firstName} ${r.guest.lastName}`, r.guest.pronouns, r.guest.email, roomLabel(r), ROOM_TYPES[r.roomTypeId].name,
      r.checkIn, r.checkOut, nightCount(r.checkIn, r.checkOut), r.status, r.source, quoteFor(r).total.toFixed(2), balance(r).toFixed(2),
    ].map((v) => `"${String(v).replace(/"/g, '""')}"`).join(','))
    const blob = new Blob([[head.join(','), ...lines].join('\n')], { type: 'text/csv' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `reservations-${tab}-${store.today}.csv`
    a.click()
  }

  return (
    <div className="space-y-5 px-4 py-5 sm:px-8 sm:py-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-semibold">Reservations</h1>
          <p className="text-sm text-muted">{rows.length} shown</p>
        </div>
        <Button onClick={exportCsv}><Download className="size-4" /> Export CSV</Button>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex max-w-full overflow-x-auto rounded-lg border border-line bg-white p-0.5">
          {TABS.map((t) => (
            <button key={t.id} onClick={() => setTab(t.id)} className={clsx('shrink-0 whitespace-nowrap rounded-md px-3 py-1.5 text-sm', tab === t.id ? 'bg-mist-100 font-medium text-mist-800' : 'text-muted hover:text-ink')}>
              {t.label}
              <span className="ml-1.5 text-xs tabular-nums opacity-60">{store.reservations.filter((r) => match(r, t.id)).length}</span>
            </button>
          ))}
        </div>
        <div className="relative w-full sm:ml-auto sm:w-80">
          <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Guest, code, room, email…" className="pl-9" />
        </div>
      </div>

      <Card className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="border-b border-line bg-paper/70 text-left text-xs text-muted">
            <tr>
              <th className="px-3 py-3 sm:px-4 font-medium">Guest</th>
              <th className="hidden px-3 py-3 sm:px-4 font-medium md:table-cell">Code</th>
              <th className="hidden px-3 py-3 sm:px-4 font-medium sm:table-cell">Room</th>
              <th className="px-3 py-3 sm:px-4 font-medium">Stay</th>
              <th className="hidden px-3 py-3 sm:px-4 font-medium sm:table-cell">Status</th>
              <th className="hidden px-3 py-3 sm:px-4 font-medium lg:table-cell">Source</th>
              <th className="hidden px-3 py-3 sm:px-4 text-right font-medium md:table-cell">Total</th>
              <th className="px-3 py-3 sm:px-4 text-right font-medium">Balance</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {rows.slice(0, 200).map((r) => {
              const bal = balance(r)
              return (
                <tr key={r.id} onClick={() => onOpen(r.id)} className="cursor-pointer hover:bg-mist-50/50">
                  <td className="px-3 py-2.5 sm:px-4">
                    <div className="flex items-center gap-3">
                      <Avatar first={r.guest.firstName} last={r.guest.lastName} className="size-8 text-xs max-sm:hidden" />
                      <div>
                        <p className="flex items-center gap-1 font-medium">{r.guest.firstName} {r.guest.lastName}{r.guest.vip && <Star className="size-3 fill-amber-400 text-amber-500" />}</p>
                        <p className="text-xs text-muted"><span className="sm:hidden">{r.roomId ? `Rm ${roomLabel(r)}` : 'No room yet'} · </span>{r.guest.pronouns || '—'}</p>
                        <div className="mt-1 sm:hidden"><StatusChip status={r.status} /></div>
                      </div>
                    </div>
                  </td>
                  <td className="hidden px-3 py-2.5 sm:px-4 font-mono text-xs md:table-cell">{r.code}</td>
                  <td className="hidden px-3 py-2.5 sm:px-4 sm:table-cell">
                    {r.roomId ? <p className="font-medium tabular-nums">{roomLabel(r)}</p> : <p className="text-xs font-medium text-mist-700">Unassigned</p>}
                    <p className="text-xs text-muted">{ROOM_TYPES[r.roomTypeId].name}</p>
                  </td>
                  <td className="px-3 py-2.5 sm:px-4">
                    <p className="whitespace-nowrap">{fmtDate(r.checkIn, 'MMM d')} – {fmtDate(r.checkOut, 'MMM d')}</p>
                    <p className="text-xs text-muted">{nightCount(r.checkIn, r.checkOut)} nights</p>
                  </td>
                  <td className="hidden px-3 py-2.5 sm:table-cell sm:px-4"><StatusChip status={r.status} /></td>
                  <td className="hidden px-3 py-2.5 sm:px-4 text-muted lg:table-cell">{r.source}</td>
                  <td className="hidden px-3 py-2.5 sm:px-4 text-right tabular-nums md:table-cell">{fmtMoney(quoteFor(r).total)}</td>
                  <td className={clsx('px-3 py-2.5 sm:px-4 text-right font-medium tabular-nums', bal > 0.005 ? 'text-amber-700' : 'text-sage-700')}>{bal > 0.005 ? fmtMoney(bal) : 'Paid'}</td>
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
