import clsx from 'clsx'
import { format, parseISO } from 'date-fns'
import { Pin, PinOff, Send } from 'lucide-react'
import { useState } from 'react'
import { Button } from '../components/ui'
import { TAG_META, TAG_ORDER } from '../lib/ops'
import { useStore } from '../store'
import type { GuestNote, NoteTag } from '../types'

export function TagChip({ tag, size = 'sm' }: { tag: NoteTag; size?: 'xs' | 'sm' }) {
  const m = TAG_META[tag]
  return (
    <span className={clsx('inline-flex items-center gap-1 whitespace-nowrap rounded-full font-medium ring-1 ring-inset', m.chip, size === 'xs' ? 'px-1.5 py-px text-[10px]' : 'px-2 py-0.5 text-[11px]')}>
      <span aria-hidden>{m.emoji}</span>
      {m.label}
    </span>
  )
}

export function TagPicker({ value, onChange }: { value: NoteTag[]; onChange: (t: NoteTag[]) => void }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {TAG_ORDER.map((t) => {
        const on = value.includes(t)
        return (
          <button
            key={t}
            type="button"
            title={TAG_META[t].hint}
            aria-pressed={on}
            onClick={() => onChange(on ? value.filter((x) => x !== t) : [...value, t])}
            className={clsx('rounded-full px-2 py-1 text-[11px] font-medium ring-1 ring-inset transition', on ? TAG_META[t].chip : 'bg-white text-muted ring-line hover:text-ink')}
          >
            {TAG_META[t].emoji} {TAG_META[t].label}
          </button>
        )
      })}
    </div>
  )
}

/** Write a note onto a guest's profile, optionally tied to the stay it happened on. */
export function NoteComposer({ guestKey, reservationId, resCode, onAdded }: { guestKey: string; reservationId?: string; resCode?: string; onAdded?: () => void }) {
  const store = useStore()
  const [text, setText] = useState('')
  const [tags, setTags] = useState<NoteTag[]>([])
  const submit = () => {
    if (!text.trim()) return
    store.addNote({ guestKey, reservationId, resCode, text: text.trim(), tags })
    setText('')
    setTags([])
    onAdded?.()
  }
  return (
    <div className="rounded-xl border border-line bg-paper/60 p-3">
      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => (e.metaKey || e.ctrlKey) && e.key === 'Enter' && submit()}
        rows={2}
        placeholder="Add a note to this guest’s profile…"
        className="w-full resize-y rounded-lg border border-line bg-white p-2.5 text-sm outline-none focus:border-mist-400 focus:ring-4 focus:ring-mist-100"
      />
      <div className="mt-2 flex flex-wrap items-end gap-2">
        <div className="min-w-0 flex-1"><TagPicker value={tags} onChange={setTags} /></div>
        <Button size="sm" variant="primary" disabled={!text.trim()} onClick={submit}><Send className="size-3.5" /> Add note</Button>
      </div>
      <p className="mt-2 text-[11px] text-muted">Stick to facts about what happened. Guests can ask to see what we keep about them.</p>
    </div>
  )
}

export function NoteItem({ note, showGuest, guestName, current, onOpenStay }: { note: GuestNote; showGuest?: boolean; guestName?: string; current?: boolean; onOpenStay?: (id: string) => void }) {
  const store = useStore()
  return (
    <li className={clsx('rounded-xl border p-3', note.pinned ? 'border-mist-200 bg-mist-50/50' : 'border-line bg-white')}>
      <div className="flex flex-wrap items-center gap-1.5">
        {note.tags.map((t) => <TagChip key={t} tag={t} size="xs" />)}
        {showGuest && guestName && <span className="text-xs font-semibold">{guestName}</span>}
        <button onClick={() => store.togglePin(note.id)} className="ml-auto rounded p-1 text-muted hover:bg-white hover:text-ink" aria-label={note.pinned ? 'Unpin note' : 'Pin note'} title={note.pinned ? 'Unpin' : 'Pin to the top of the profile'}>
          {note.pinned ? <PinOff className="size-3.5" /> : <Pin className="size-3.5" />}
        </button>
      </div>
      <p className="mt-1 whitespace-pre-line text-sm">{note.text}</p>
      <p className="mt-1.5 text-[11px] text-muted">
        {note.by} · {format(parseISO(note.at), 'MMM d, yyyy · h:mm a')}
        {note.resCode && (
          <>
            {' · '}
            {onOpenStay && note.reservationId ? (
              <button className="font-mono text-mist-700 hover:underline" onClick={() => onOpenStay(note.reservationId!)}>{note.resCode}</button>
            ) : (
              <span className="font-mono">{note.resCode}</span>
            )}
            {current && <span className="ml-1 rounded bg-sage-100 px-1 text-sage-700">this stay</span>}
          </>
        )}
      </p>
    </li>
  )
}

/** Pinned first, then newest. */
export const sortNotes = (notes: GuestNote[]) => [...notes].sort((a, b) => Number(!!b.pinned) - Number(!!a.pinned) || b.at.localeCompare(a.at))
