import { Mail, MapPin, Phone, Star, X } from 'lucide-react'
import { useEffect, useMemo } from 'react'
import { Avatar, StatusChip } from '../components/ui'
import { useToast } from '../components/Toast'
import { COUNTRIES, ROOM_TYPES } from '../data/hotel'
import { fmtDate, fmtMoney0 } from '../lib/format'
import { buildProfiles, roomLabel } from '../lib/ops'
import { useStore } from '../store'
import { NoteComposer, NoteItem, TagChip, sortNotes } from './Notes'

export function GuestDrawer({ guestKey, onClose, onOpenStay }: { guestKey: string; onClose: () => void; onOpenStay: (id: string) => void }) {
  const store = useStore()
  const toast = useToast()
  const p = useMemo(() => buildProfiles(store.reservations, store.notes).get(guestKey), [store.reservations, store.notes, guestKey])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  if (!p) return null
  const g = p.guest
  // New notes attach to the stay that's happening now or next, if there is one.
  const live = p.stays.find((r) => r.status === 'checked_in') ?? [...p.stays].reverse().find((r) => r.status === 'confirmed')
  const country = COUNTRIES.find((c) => c.code === g.address.country)?.name

  return (
    <div className="fade-in fixed inset-0 z-[45] bg-ink/20" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <aside className="slide-in absolute inset-y-0 right-0 flex w-[min(520px,100%)] flex-col bg-white shadow-2xl shadow-ink/20">
        <header className="border-b border-line p-5 sm:p-6">
          <div className="flex items-start gap-4">
            <Avatar first={g.firstName} last={g.lastName} className="size-12 text-base" />
            <div className="min-w-0 flex-1">
              <p className="text-xs font-medium uppercase tracking-wider text-muted">Guest profile</p>
              <div className="flex items-center gap-2">
                <h2 className="truncate font-display text-xl font-semibold">{g.firstName} {g.lastName}</h2>
                {g.vip && <Star className="size-4 shrink-0 fill-amber-400 text-amber-500" aria-label="VIP" />}
              </div>
              {g.pronouns && <span className="mt-1 inline-block rounded-full bg-sage-50 px-2 py-0.5 text-xs font-medium text-sage-700">{g.pronouns}</span>}
            </div>
            <button onClick={onClose} className="rounded-lg p-2 text-muted hover:bg-mist-50 hover:text-ink" aria-label="Close"><X className="size-5" /></button>
          </div>
          <div className="mt-4 grid grid-cols-3 gap-2 text-center">
            {[[p.stays.length, 'stays'], [p.nights, 'nights'], [fmtMoney0(p.spend), 'lifetime']].map(([v, l]) => (
              <div key={l} className="rounded-xl bg-paper py-2">
                <p className="font-semibold tabular-nums">{v}</p>
                <p className="text-[11px] text-muted">{l}</p>
              </div>
            ))}
          </div>
          {p.tags.length > 0 && <div className="mt-3 flex flex-wrap gap-1.5">{p.tags.map((t) => <TagChip key={t} tag={t} />)}</div>}
        </header>

        <div className="min-h-0 flex-1 space-y-6 overflow-y-auto p-5 sm:p-6">
          <div className="space-y-1.5 text-sm">
            <p className="flex items-center gap-2"><Mail className="size-4 text-muted" /> {g.email}</p>
            <p className="flex items-center gap-2"><Phone className="size-4 text-muted" /> {g.phone}</p>
            <p className="flex items-start gap-2"><MapPin className="mt-0.5 size-4 text-muted" /> {[g.address.line1, g.address.city, g.address.region, country].filter(Boolean).join(', ')}</p>
          </div>

          <div>
            <h3 className="mb-2 text-xs font-medium uppercase tracking-wider text-muted">Notes · {p.notes.length}</h3>
            <NoteComposer guestKey={p.key} reservationId={live?.id} resCode={live?.code} onAdded={() => toast({ tone: 'success', title: 'Note added', body: live ? `Linked to stay ${live.code}` : 'Saved to the profile' })} />
            <ul className="mt-3 space-y-2">
              {sortNotes(p.notes).map((n) => <NoteItem key={n.id} note={n} onOpenStay={onOpenStay} />)}
            </ul>
          </div>

          <div>
            <h3 className="mb-2 text-xs font-medium uppercase tracking-wider text-muted">Stays</h3>
            <ul className="divide-y divide-line rounded-xl border border-line">
              {p.stays.map((r) => (
                <li key={r.id}>
                  <button onClick={() => onOpenStay(r.id)} className="flex w-full items-center gap-3 px-3 py-2.5 text-left text-sm hover:bg-paper">
                    <div className="min-w-0 flex-1">
                      <p className="font-medium">{fmtDate(r.checkIn, 'MMM d, yyyy')} → {fmtDate(r.checkOut, 'MMM d')}</p>
                      <p className="text-xs text-muted">{ROOM_TYPES[r.roomTypeId].name} · {r.roomId ? `Rm ${roomLabel(r)}` : 'no room yet'} · <span className="font-mono">{r.code}</span></p>
                    </div>
                    <StatusChip status={r.status} />
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </aside>
    </div>
  )
}
