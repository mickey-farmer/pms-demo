import clsx from 'clsx'
import { BedDouble, CalendarDays, CalendarPlus, LayoutDashboard, ListChecks, Search, Tags, User, Users } from 'lucide-react'
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { fmtDate } from '../lib/format'
import { useStore } from '../store'
import { Kbd, StatusChip } from './ui'
import type { View } from '../App'
import { roomLabel } from '../lib/ops'

interface Item {
  id: string
  label: string
  hint?: ReactNode
  icon: typeof Search
  run: () => void
}

export function CommandPalette({ onClose, onNav, onNew, onOpen }: { onClose: () => void; onNav: (v: View) => void; onNew: () => void; onOpen: (id: string) => void }) {
  const store = useStore()
  const [q, setQ] = useState('')
  const [i, setI] = useState(0)
  const listRef = useRef<HTMLUListElement>(null)

  const items = useMemo<Item[]>(() => {
    const actions: Item[] = [
      { id: 'new', label: 'New reservation', icon: CalendarPlus, run: onNew },
      { id: 'dash', label: 'Go to Dashboard', icon: LayoutDashboard, run: () => onNav('dashboard') },
      { id: 'cal', label: 'Go to Calendar', icon: CalendarDays, run: () => onNav('calendar') },
      { id: 'res', label: 'Go to Reservations', icon: ListChecks, run: () => onNav('reservations') },
      { id: 'rooms', label: 'Go to Rooms & housekeeping', icon: BedDouble, run: () => onNav('rooms') },
      { id: 'guests', label: 'Go to Guests & notes', icon: Users, run: () => onNav('guests') },
      { id: 'rates', label: 'Go to Rates', icon: Tags, run: () => onNav('rates') },
    ]
    const needle = q.trim().toLowerCase()
    const acts = actions.filter((a) => !needle || a.label.toLowerCase().includes(needle))
    if (!needle) return acts
    const res = store.reservations
      .filter((r) => `${r.guest.firstName} ${r.guest.lastName} ${r.code} ${roomLabel(r)}`.toLowerCase().includes(needle))
      .sort((a, b) => Math.abs(Date.parse(a.checkIn) - Date.now()) - Math.abs(Date.parse(b.checkIn) - Date.now()))
      .slice(0, 8)
      .map<Item>((r) => ({
        id: r.id,
        label: `${r.guest.firstName} ${r.guest.lastName}`,
        hint: (
          <span className="flex items-center gap-2">
            <span className="font-mono">{r.code}</span> · {r.roomId ? `Rm ${roomLabel(r)}` : 'Unassigned'} · {fmtDate(r.checkIn, 'MMM d')} <StatusChip status={r.status} />
          </span>
        ),
        icon: User,
        run: () => onOpen(r.id),
      }))
    return [...res, ...acts]
  }, [q, store.reservations, onNav, onNew, onOpen])

  useEffect(() => setI(0), [q])
  useEffect(() => {
    listRef.current?.querySelector(`[data-i="${i}"]`)?.scrollIntoView({ block: 'nearest' })
  }, [i])

  const run = (item?: Item) => {
    if (!item) return
    onClose()
    item.run()
  }

  return (
    <div className="fade-in fixed inset-0 z-[60] flex items-start justify-center bg-ink/25 px-3 pt-[8vh] backdrop-blur sm:px-0 sm:pt-[14vh]-[2px]" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="pop-in w-full sm:w-[min(620px,92vw)] overflow-hidden rounded-2xl border border-line bg-white shadow-2xl shadow-ink/20">
        <div className="flex items-center gap-3 border-b border-line px-4">
          <Search className="size-5 text-muted" />
          <input
            autoFocus
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'ArrowDown') { e.preventDefault(); setI((x) => Math.min(items.length - 1, x + 1)) }
              if (e.key === 'ArrowUp') { e.preventDefault(); setI((x) => Math.max(0, x - 1)) }
              if (e.key === 'Enter') run(items[i])
              if (e.key === 'Escape') onClose()
            }}
            placeholder="Search guests, confirmation codes, rooms… or jump anywhere"
            className="h-14 flex-1 bg-transparent text-[15px] outline-none placeholder:text-muted/70"
          />
          <Kbd>esc</Kbd>
        </div>
        <ul ref={listRef} className="max-h-[50vh] overflow-y-auto p-2">
          {items.length === 0 && <li className="px-3 py-8 text-center text-sm text-muted">No matches for “{q}”.</li>}
          {items.map((it, idx) => (
            <li key={it.id} data-i={idx}>
              <button
                onMouseMove={() => setI(idx)}
                onClick={() => run(it)}
                className={clsx('flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left', idx === i && 'bg-mist-50')}
              >
                <it.icon className={clsx('size-4', idx === i ? 'text-mist-600' : 'text-muted')} />
                <span className="text-sm font-medium">{it.label}</span>
                {it.hint && <span className="ml-auto text-xs text-muted">{it.hint}</span>}
              </button>
            </li>
          ))}
        </ul>
        <div className="flex gap-4 border-t border-line bg-paper/60 px-4 py-2 text-[11px] text-muted">
          <span><Kbd>↑</Kbd> <Kbd>↓</Kbd> navigate</span>
          <span><Kbd>↵</Kbd> open</span>
          <span className="ml-auto"><Kbd>N</Kbd> new reservation from anywhere</span>
        </div>
      </div>
    </div>
  )
}
