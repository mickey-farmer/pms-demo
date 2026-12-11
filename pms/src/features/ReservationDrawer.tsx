import clsx from 'clsx'
import { BedDouble, CalendarDays, CreditCard, DoorClosed, DoorOpen, KeyRound, Mail, MapPin, NotebookPen, Phone, Receipt, Star, TriangleAlert, UserRound, X, XCircle } from 'lucide-react'
import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { COUNTRIES, RATE_PLANS, ROOM_BY_ID, ROOM_TYPES } from '../data/hotel'
import { BRAND_LABEL } from '../lib/card'
import { fmtDate, fmtMoney } from '../lib/format'
import { balance, paidTotal, quoteFor } from '../lib/pricing'
import { useStore } from '../store'
import { useToast } from '../components/Toast'
import { Avatar, Button, HkChip, StatusChip } from '../components/ui'
import { Folio } from './NewReservation'
import { assignableRooms, buildProfiles, guestKey } from '../lib/ops'
import { NoteComposer, NoteItem, TagChip, sortNotes } from './Notes'

export function ReservationDrawer({ id, onClose, onOpenGuest }: { id: string; onClose: () => void; onOpenGuest?: (key: string) => void }) {
  const store = useStore()
  const toast = useToast()
  const res = store.reservations.find((r) => r.id === id)
  const [confirmCancel, setConfirmCancel] = useState(false)
  const [picking, setPicking] = useState(false)
  const key = res ? guestKey(res.guest) : ''
  const profile = useMemo(() => (res ? buildProfiles(store.reservations, store.notes).get(key) : undefined), [store.reservations, store.notes, key, res])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  if (!res) return null
  const room = res.roomId ? ROOM_BY_ID[res.roomId] : null
  const q = quoteFor(res)
  const bal = balance(res)
  const hk = res.roomId ? store.housekeeping[res.roomId] : undefined
  const options = assignableRooms(store.reservations, store.housekeeping, res.roomTypeId, res.checkIn, res.checkOut, res.id)
  const canAssign = res.status === 'confirmed'
  const notes = sortNotes(profile?.notes ?? [])
  const pastStays = (profile?.stays.length ?? 1) - 1
  const flags = (profile?.tags ?? []).filter((t) => t === 'caution' || t === 'accessibility' || t === 'great')
  const assign = (roomId: string) => {
    store.assignRoom(res.id, roomId)
    setPicking(false)
    toast({ tone: 'success', title: `Room ${ROOM_BY_ID[roomId].number} assigned`, body: `${g.firstName} ${g.lastName} · ${fmtDate(res.checkIn, 'MMM d')}` })
  }
  const today = store.today
  const canCheckIn = res.status === 'confirmed' && res.checkIn <= today
  const canCheckOut = res.status === 'checked_in'
  const g = res.guest
  const country = COUNTRIES.find((c) => c.code === g.address.country)?.name

  return (
    <div className="fade-in fixed inset-0 z-40 bg-ink/20" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <aside className="slide-in absolute inset-y-0 right-0 flex w-[min(520px,100%)] flex-col bg-white shadow-2xl shadow-ink/20">
        <header className="border-b border-line p-6">
          <div className="flex items-start gap-4">
            <Avatar first={g.firstName} last={g.lastName} className="size-12 text-base" />
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <h2 className="truncate font-display text-xl font-semibold">{g.firstName} {g.lastName}</h2>
                {g.vip && <Star className="size-4 shrink-0 fill-amber-400 text-amber-500" aria-label="VIP" />}
              </div>
              <div className="mt-1 flex flex-wrap items-center gap-2 text-sm text-muted">
                {g.pronouns && <span className="rounded-full bg-sage-50 px-2 py-0.5 text-xs font-medium text-sage-700">{g.pronouns}</span>}
                <span className="font-mono text-xs">{res.code}</span>
                <StatusChip status={res.status} />
              </div>
            </div>
            <button onClick={onClose} className="rounded-lg p-2 text-muted hover:bg-mist-50 hover:text-ink" aria-label="Close"><X className="size-5" /></button>
          </div>
          <div className="mt-5 flex flex-wrap gap-2">
            {canCheckIn && room && (
              <Button variant="sage" onClick={() => {
                store.setStatus(res.id, 'checked_in')
                toast({ tone: 'success', title: `${g.firstName} checked in`, body: `Room ${room.number} · keys issued` })
              }}><DoorOpen className="size-4" /> Check in</Button>
            )}
            {canCheckOut && (
              <Button variant="primary" onClick={() => {
                if (bal > 0.005) {
                  store.addPayment(res.id, { amount: bal, method: res.payment.method === 'property' ? 'card' : res.payment.method, note: 'Settled at checkout' })
                }
                store.setStatus(res.id, 'checked_out')
                toast({ tone: 'success', title: `${g.firstName} checked out`, body: `${bal > 0.005 ? `${fmtMoney(bal)} collected. ` : ''}Room ${room?.number} sent to housekeeping.` })
              }}><DoorClosed className="size-4" /> Check out{bal > 0.005 && ` & collect ${fmtMoney(bal)}`}</Button>
            )}
            {res.status === 'confirmed' && bal > 0.005 && (
              <Button onClick={() => {
                store.addPayment(res.id, { amount: bal, method: res.payment.method === 'property' ? 'card' : res.payment.method, note: 'Balance collected' })
                toast({ tone: 'success', title: 'Payment recorded', body: `${fmtMoney(bal)} on ${res.payment.last4 ? `•••• ${res.payment.last4}` : 'file'}` })
              }}><CreditCard className="size-4" /> Collect {fmtMoney(bal)}</Button>
            )}
            <Button onClick={() => toast({ tone: 'info', title: 'Confirmation re-sent', body: `To ${g.email} (demo)` })}><Mail className="size-4" /> Resend</Button>
            {res.status === 'confirmed' && !confirmCancel && (
              <Button variant="danger" onClick={() => setConfirmCancel(true)}><XCircle className="size-4" /> Cancel</Button>
            )}
          </div>
          {confirmCancel && (
            <div className="mt-3 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm">
              <p className="font-medium text-rose-800">Cancel this reservation?</p>
              <p className="mt-0.5 text-rose-700/80">{RATE_PLANS[res.ratePlan].policy}</p>
              <div className="mt-2 flex gap-2">
                <Button size="sm" variant="danger" onClick={() => {
                  store.setStatus(res.id, 'cancelled')
                  setConfirmCancel(false)
                  toast({ tone: 'info', title: 'Reservation cancelled', body: `${res.code} · ${room ? `room ${room.number}` : 'room type'} released` })
                }}>Yes, cancel</Button>
                <Button size="sm" variant="ghost" onClick={() => setConfirmCancel(false)}>Keep it</Button>
              </div>
            </div>
          )}
          {canCheckIn && room && (hk === 'dirty' || hk === 'out_of_order') && (
            <p className="mt-3 flex items-center gap-2 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800">
              <TriangleAlert className="size-4" /> Room {room.number} is {hk === 'dirty' ? 'not cleaned yet' : 'out of order'}. Check with housekeeping first.
            </p>
          )}
          {canAssign && (!room || picking) && (
            <div className={clsx('mt-3 rounded-xl border p-3', canCheckIn && !room ? 'border-sage-300 bg-sage-50' : 'border-line bg-paper')}>
              <p className="flex items-center gap-1.5 text-sm font-medium"><KeyRound className="size-4 text-sage-600" /> {canCheckIn && !room ? 'Assign a room to check in' : room ? 'Move to another room' : 'Assign a room'}</p>
              {!canCheckIn && !room && <p className="mt-0.5 text-xs text-muted">Usually done on the day. Assigning early is a promise to the guest, so only do it when there’s a reason.</p>}
              {options.length === 0 ? (
                <p className="mt-2 text-sm text-rose-700">No {ROOM_TYPES[res.roomTypeId].name} is free for the whole stay. Talk to the shift lead about an upgrade.</p>
              ) : (
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {options.map((r) => (
                    <button key={r.id} onClick={() => assign(r.id)} className="flex items-center gap-2 rounded-lg border border-line bg-white px-2.5 py-1.5 text-sm hover:border-sage-400">
                      <b className="tabular-nums">{r.number}</b> <HkChip s={store.housekeeping[r.id]} />
                    </button>
                  ))}
                </div>
              )}
              {picking && <button className="mt-2 text-xs text-muted hover:text-ink" onClick={() => setPicking(false)}>Keep room {room?.number}</button>}
            </div>
          )}
          {flags.length > 0 && (
            <button onClick={() => onOpenGuest?.(key)} className="mt-3 flex w-full flex-wrap items-center gap-1.5 rounded-xl border border-line bg-white px-3 py-2 text-left text-sm hover:border-mist-300">
              <span className="text-xs font-medium text-muted">Guest flags</span>
              {flags.map((t) => <TagChip key={t} tag={t} />)}
              <span className="ml-auto text-xs font-medium text-mist-700">See profile →</span>
            </button>
          )}
        </header>

        <div className="min-h-0 flex-1 space-y-6 overflow-y-auto p-6">
          <div className="grid grid-cols-2 gap-3">
            <Info icon={CalendarDays} label="Stay">
              {fmtDate(res.checkIn, 'MMM d')} → {fmtDate(res.checkOut, 'MMM d')}
              <span className="block text-xs text-muted">{q.nightCount} nights · {res.adults}A{res.children ? ` ${res.children}C` : ''}</span>
            </Info>
            <Info icon={BedDouble} label="Room">
              {room ? <>{room.number} · {ROOM_TYPES[res.roomTypeId].name}</> : <>{ROOM_TYPES[res.roomTypeId].name}<span className="block text-xs font-normal text-mist-700">Room not assigned yet</span></>}
              {hk && <span className="mt-1 block"><HkChip s={hk} /></span>}
              {room && canAssign && !picking && <button onClick={() => setPicking(true)} className="mt-1 block text-xs font-medium text-mist-700 hover:underline">Change room</button>}
            </Info>
            <Info icon={Receipt} label="Rate plan">
              {RATE_PLANS[res.ratePlan].name}
              <span className="block text-xs text-muted">via {res.source} · booked {fmtDate(res.createdAt, 'MMM d')}</span>
            </Info>
            <Info icon={CreditCard} label="Payment">
              {res.payment.method === 'card' ? `${BRAND_LABEL[res.payment.cardBrand ?? 'unknown']} •••• ${res.payment.last4}` : res.payment.method === 'bank' ? 'Bank transfer' : res.payment.method === 'cash' ? 'Cash' : 'Pay at property'}
              {res.payment.expiry && <span className="block text-xs text-muted">exp {res.payment.expiry}</span>}
            </Info>
          </div>

          <div>
            <h3 className="mb-2 text-xs font-medium uppercase tracking-wider text-muted">Contact</h3>
            <div className="space-y-1.5 text-sm">
              <p className="flex items-center gap-2"><Mail className="size-4 text-muted" /> {g.email}</p>
              <p className="flex items-center gap-2"><Phone className="size-4 text-muted" /> {g.phone}</p>
              <p className="flex items-start gap-2"><MapPin className="mt-0.5 size-4 text-muted" /> {[g.address.line1, g.address.line2, g.address.city, g.address.region, g.address.postal, country].filter(Boolean).join(', ')}</p>
            </div>
          </div>

          {res.requests && (
            <div className="rounded-xl border border-sage-200 bg-sage-50 p-3 text-sm text-sage-800">
              <span className="font-medium">Request:</span> {res.requests}
            </div>
          )}

          <div>
            <div className="mb-2 flex items-center gap-2">
              <h3 className="flex items-center gap-1.5 text-xs font-medium uppercase tracking-wider text-muted"><NotebookPen className="size-3.5" /> Guest notes</h3>
              {onOpenGuest && (
                <button onClick={() => onOpenGuest(key)} className="ml-auto flex items-center gap-1 text-xs font-medium text-mist-700 hover:underline">
                  <UserRound className="size-3.5" /> Profile{pastStays > 0 && ` · ${pastStays} other stay${pastStays > 1 ? 's' : ''}`}
                </button>
              )}
            </div>
            <NoteComposer guestKey={key} reservationId={res.id} resCode={res.code} onAdded={() => toast({ tone: 'success', title: 'Note added', body: `Saved to ${g.firstName}’s profile.` })} />
            {notes.length > 0 && (
              <ul className="mt-3 space-y-2">
                {notes.map((n) => <NoteItem key={n.id} note={n} current={n.reservationId === res.id} />)}
              </ul>
            )}
          </div>

          <div>
            <h3 className="text-xs font-medium uppercase tracking-wider text-muted">Folio</h3>
            <Folio q={q} />
            <div className="mt-3 flex justify-between border-t border-line pt-3 font-semibold">
              <span>Total</span>
              <span className="tabular-nums">{fmtMoney(q.total)}</span>
            </div>
          </div>

          <div>
            <h3 className="mb-2 text-xs font-medium uppercase tracking-wider text-muted">Payments</h3>
            {res.payments.length === 0 ? (
              <p className="text-sm text-muted">No payments yet.</p>
            ) : (
              <ul className="divide-y divide-line rounded-xl border border-line text-sm">
                {res.payments.map((p) => (
                  <li key={p.id} className="flex justify-between px-3 py-2">
                    <span>{p.note} <span className="text-muted">· {fmtDate(p.date, 'MMM d')}</span></span>
                    <span className="tabular-nums text-sage-700">−{fmtMoney(p.amount)}</span>
                  </li>
                ))}
              </ul>
            )}
            <div className={clsx('mt-3 flex justify-between rounded-xl px-3 py-2.5 text-sm font-semibold', bal > 0.005 ? 'bg-amber-50 text-amber-800' : 'bg-sage-50 text-sage-800')}>
              <span>{res.status === 'cancelled' ? 'Cancelled · no balance' : bal > 0.005 ? 'Balance due' : 'Paid in full'}</span>
              <span className="tabular-nums">{fmtMoney(Math.max(0, bal))}</span>
            </div>
            <p className="mt-1 text-right text-xs text-muted">Paid so far {fmtMoney(paidTotal(res))}</p>
          </div>
        </div>
      </aside>
    </div>
  )
}

function Info({ icon: Icon, label, children }: { icon: typeof Mail; label: string; children: ReactNode }) {
  return (
    <div className="rounded-xl border border-line p-3">
      <p className="mb-1 flex items-center gap-1.5 text-xs text-muted"><Icon className="size-3.5" /> {label}</p>
      <div className="text-sm font-medium">{children}</div>
    </div>
  )
}
