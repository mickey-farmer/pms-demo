import clsx from 'clsx'
import { Search, Star } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Avatar, Card, Input } from '../components/ui'
import { fmtDate } from '../lib/format'
import { buildProfiles } from '../lib/ops'
import { useStore } from '../store'
import type { NoteTag } from '../types'
import { NoteItem, TagChip, TagPicker, sortNotes } from '../features/Notes'

type Tab = 'guests' | 'notes'

export function GuestsPage({ onOpenGuest, onOpenStay }: { onOpenGuest: (key: string) => void; onOpenStay: (id: string) => void }) {
  const store = useStore()
  const [tab, setTab] = useState<Tab>('guests')
  const [q, setQ] = useState('')
  const [tags, setTags] = useState<NoteTag[]>([])
  const profiles = useMemo(() => [...buildProfiles(store.reservations, store.notes).values()], [store.reservations, store.notes])
  const needle = q.trim().toLowerCase()

  const guests = profiles
    .filter((p) => !tags.length || tags.some((t) => p.tags.includes(t)))
    .filter((p) => !needle || `${p.guest.firstName} ${p.guest.lastName} ${p.guest.email} ${p.guest.phone} ${p.notes.map((n) => n.text).join(' ')}`.toLowerCase().includes(needle))
    .sort((a, b) => b.tags.length - a.tags.length || b.stays[0].checkIn.localeCompare(a.stays[0].checkIn))

  const nameOf = new Map(profiles.map((p) => [p.key, `${p.guest.firstName} ${p.guest.lastName}`]))
  const notes = store.notes
    .filter((n) => !tags.length || tags.some((t) => n.tags.includes(t)))
    .filter((n) => !needle || `${n.text} ${nameOf.get(n.guestKey) ?? ''} ${n.resCode ?? ''} ${n.by}`.toLowerCase().includes(needle))
    .sort((a, b) => b.at.localeCompare(a.at))

  return (
    <div className="space-y-5 px-4 py-5 sm:px-8 sm:py-6">
      <div>
        <h1 className="font-display text-2xl font-semibold">Guests</h1>
        <p className="text-sm text-muted">Every stay and note, joined up by guest. Notes written on a booking land here and follow the guest to future stays.</p>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <div className="flex rounded-lg border border-line bg-white p-0.5">
          {([['guests', `Guests ${profiles.length}`], ['notes', `Note history ${store.notes.length}`]] as const).map(([id, label]) => (
            <button key={id} onClick={() => setTab(id)} className={clsx('whitespace-nowrap rounded-md px-3 py-1.5 text-sm', tab === id ? 'bg-mist-100 font-medium text-mist-800' : 'text-muted hover:text-ink')}>{label}</button>
          ))}
        </div>
        <div className="relative w-full sm:ml-auto sm:w-80">
          <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder={tab === 'guests' ? 'Name, email, phone or note text…' : 'Search notes, guests, codes, authors…'} className="pl-9" />
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs text-muted">Filter by tag</span>
        <TagPicker value={tags} onChange={setTags} />
        {tags.length > 0 && <button onClick={() => setTags([])} className="text-xs text-muted hover:text-ink">Clear</button>}
      </div>

      {tab === 'guests' ? (
        <Card className="overflow-hidden">
          {guests.length === 0 ? <p className="p-6 text-center text-sm text-muted">No guests match.</p> : (
            <ul className="divide-y divide-line">
              {guests.map((p) => {
                const top = sortNotes(p.notes)[0]
                const last = p.stays[0]
                return (
                  <li key={p.key}>
                    <button onClick={() => onOpenGuest(p.key)} className="flex w-full items-start gap-3 px-4 py-3 text-left hover:bg-mist-50/50">
                      <Avatar first={p.guest.firstName} last={p.guest.lastName} className="size-9 text-xs max-sm:hidden" />
                      <div className="min-w-0 flex-1">
                        <p className="flex flex-wrap items-center gap-x-2 gap-y-1 font-medium">
                          {p.guest.firstName} {p.guest.lastName}
                          {p.guest.vip && <Star className="size-3 fill-amber-400 text-amber-500" />}
                          {p.guest.pronouns && <span className="text-xs font-normal text-muted">{p.guest.pronouns}</span>}
                          {p.tags.map((t) => <TagChip key={t} tag={t} size="xs" />)}
                        </p>
                        <p className="truncate text-xs text-muted">{p.guest.email}</p>
                        {top && <p className="mt-1 line-clamp-1 text-sm text-ink/80">“{top.text}”</p>}
                      </div>
                      <div className="shrink-0 text-right text-xs text-muted">
                        <p><b className="text-ink tabular-nums">{p.stays.length}</b> stays</p>
                        <p>{last.checkIn >= store.today ? 'next' : 'last'} {fmtDate(last.checkIn, 'MMM d')}</p>
                      </div>
                    </button>
                  </li>
                )
              })}
            </ul>
          )}
        </Card>
      ) : (
        <div>
          {notes.length === 0 ? <Card className="p-6 text-center text-sm text-muted">No notes match.</Card> : (
            <div className="space-y-3">
              {notes.map((n) => (
                <div key={n.id}>
                  <button onClick={() => onOpenGuest(n.guestKey)} className="mb-1 text-xs font-semibold text-mist-700 hover:underline">{nameOf.get(n.guestKey) ?? n.guestKey}</button>
                  <ul><NoteItem note={n} onOpenStay={onOpenStay} /></ul>
                </div>
              ))}
            </div>
          )}
          <p className="mt-3 text-xs text-muted">Showing {notes.length} of {store.notes.length} notes, newest first.</p>
        </div>
      )}
    </div>
  )
}
