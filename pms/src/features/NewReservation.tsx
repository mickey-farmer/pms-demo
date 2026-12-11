import clsx from 'clsx'
import { addDays, parseISO } from 'date-fns'
import {
  ArrowLeft, ArrowRight, BedDouble, Building2, CalendarDays, Check, CreditCard, Landmark, Lock, Mail, Minus, Plus, Sparkles, Star, Users, Wallet, X,
} from 'lucide-react'
import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { COUNTRIES, HOTEL, PRONOUNS, RATE_PLANS, ROOMS, ROOM_TYPES, SOURCES } from '../data/hotel'
import { roomIsFree } from '../data/seed'
import { BRAND_GRADIENT, BRAND_LABEL, cvcLength, detectBrand, expiryValid, formatCardNumber, formatExpiry, luhn } from '../lib/card'
import { confirmationCode, fmtDate, fmtMoney, fmtMoney0, toISO, uid } from '../lib/format'
import { depositDue, nightlyRate, quote, type Quote } from '../lib/pricing'
import { useStore } from '../store'
import { useToast } from '../components/Toast'
import { Button, Field, Input, Select, TypeSwatch } from '../components/ui'
import type { DepositPolicy, Guest, NoteTag, PaymentMethod, RatePlanId, Reservation, RoomTypeId, Source } from '../types'
import { TAG_META, assignableRooms, buildProfiles, guestKey, typeAvailability } from '../lib/ops'
import { TagChip, TagPicker, sortNotes } from './Notes'

export interface BookingDraft {
  roomId?: string
  checkIn?: string
  checkOut?: string
}

const STEPS = [
  { id: 'stay', label: 'Stay', icon: CalendarDays },
  { id: 'guest', label: 'Guest', icon: Users },
  { id: 'payment', label: 'Payment', icon: CreditCard },
  { id: 'review', label: 'Review', icon: Check },
] as const

const emptyGuest = (): Guest => ({
  firstName: '',
  lastName: '',
  pronouns: '',
  email: '',
  phone: '',
  address: { line1: '', line2: '', city: '', region: '', postal: '', country: 'US' },
  vip: false,
})

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

export function NewReservation({
  draft,
  onClose,
  onOpenReservation,
}: {
  draft: BookingDraft
  onClose: () => void
  onOpenReservation: (id: string) => void
}) {
  const store = useStore()
  const toast = useToast()
  const today = store.today

  const [step, setStep] = useState(0)
  const [folioOpen, setFolioOpen] = useState(false)
  const [tried, setTried] = useState<Record<number, boolean>>({})
  const [done, setDone] = useState<Reservation | null>(null)

  // ── stay
  const presetRoom = draft.roomId ? ROOMS.find((r) => r.id === draft.roomId) : undefined
  const [checkIn, setCheckIn] = useState(draft.checkIn ?? today)
  const [checkOut, setCheckOut] = useState(draft.checkOut ?? toISO(addDays(parseISO(draft.checkIn ?? today), 2)))
  const [adults, setAdults] = useState(2)
  const [children, setChildren] = useState(0)
  const [ratePlan, setRatePlan] = useState<RatePlanId>('flex')
  const [roomTypeId, setRoomTypeId] = useState<RoomTypeId | null>(presetRoom?.typeId ?? null)
  const [roomId, setRoomId] = useState<string>(presetRoom?.id ?? '')
  // Rooms are normally assigned on arrival. Pre-assigning is opt-in (or comes from booking a specific room on the calendar).
  const [assignNow, setAssignNow] = useState(!!presetRoom)
  const [bookingNote, setBookingNote] = useState('')
  const [noteTags, setNoteTags] = useState<NoteTag[]>([])
  const [source, setSource] = useState<Source>('Direct')

  // ── guest
  const [guest, setGuest] = useState<Guest>(emptyGuest)
  const [customPronouns, setCustomPronouns] = useState('')
  const [requests, setRequests] = useState('')

  // ── payment
  const [method, setMethod] = useState<PaymentMethod>('card')
  const [deposit, setDeposit] = useState<DepositPolicy>('first')
  const [cardNumber, setCardNumber] = useState('')
  const [holder, setHolder] = useState('')
  const [expiry, setExpiry] = useState('')
  const [cvc, setCvc] = useState('')
  const [reference, setReference] = useState('')
  const [agreed, setAgreed] = useState(false)

  const datesValid = checkOut > checkIn && checkIn >= today
  const nights = datesValid ? quote({ roomTypeId: 'QN', checkIn, checkOut, ratePlan, adults }).nightCount : 0
  const guests = adults + children

  const freeRoomsByType = useMemo(() => {
    const out = {} as Record<RoomTypeId, string[]>
    for (const t of Object.keys(ROOM_TYPES) as RoomTypeId[]) {
      out[t] = datesValid ? assignableRooms(store.reservations, store.housekeeping, t, checkIn, checkOut).map((r) => r.id) : []
    }
    return out
  }, [store.reservations, store.housekeeping, checkIn, checkOut, datesValid])

  const availByType = useMemo(() => {
    const out = {} as Record<RoomTypeId, number>
    for (const t of Object.keys(ROOM_TYPES) as RoomTypeId[]) out[t] = datesValid ? typeAvailability(store.reservations, store.housekeeping, t, checkIn, checkOut) : 0
    return out
  }, [store.reservations, store.housekeeping, checkIn, checkOut, datesValid])

  // Keep the assigned room valid as dates / type change.
  useEffect(() => {
    if (!roomTypeId || !assignNow) return
    const free = freeRoomsByType[roomTypeId]
    if (!free.includes(roomId)) setRoomId(free[0] ?? '')
  }, [roomTypeId, freeRoomsByType, roomId, assignNow])

  const q: Quote | null = roomTypeId && datesValid ? quote({ roomTypeId, checkIn, checkOut, ratePlan, adults }) : null
  const brand = detectBrand(cardNumber)
  const dueNow = q ? (method === 'property' ? 0 : depositDue(q, ratePlan === 'nonref' ? 'full' : deposit, ratePlan)) : 0
  const pronouns = guest.pronouns === '__custom' ? customPronouns.trim() : guest.pronouns
  const profiles = useMemo(() => buildProfiles(store.reservations, store.notes), [store.reservations, store.notes])
  const returning = EMAIL_RE.test(guest.email.trim()) ? profiles.get(guestKey(guest)) : undefined
  const country = COUNTRIES.find((c) => c.code === guest.address.country) ?? COUNTRIES[0]

  // ── validation
  const errors = {
    stay: {
      dates: !datesValid && (checkIn < today ? 'Arrival can’t be in the past' : 'Departure must be after arrival'),
      type: !roomTypeId && 'Choose a room type',
      room: roomTypeId && (availByType[roomTypeId] === 0 ? 'This room type is sold out for these dates' : assignNow && !roomId && 'No single room of this type is free for the whole stay. Let the desk assign it on arrival instead.'),
      occupancy: roomTypeId && guests > ROOM_TYPES[roomTypeId].maxOccupancy && `${ROOM_TYPES[roomTypeId].name} sleeps up to ${ROOM_TYPES[roomTypeId].maxOccupancy}`,
    },
    guest: {
      firstName: !guest.firstName.trim() && 'Required',
      lastName: !guest.lastName.trim() && 'Required',
      email: !EMAIL_RE.test(guest.email.trim()) && 'Enter a valid email',
      phone: guest.phone.replace(/\D/g, '').length < 7 && 'Enter a phone number',
      line1: !guest.address.line1.trim() && 'Required',
      city: !guest.address.city.trim() && 'Required',
      pronouns: guest.pronouns === '__custom' && !customPronouns.trim() && 'Add the guest’s pronouns or choose another option',
    },
    payment: {
      holder: method === 'card' && !holder.trim() && 'Name on card is required',
      number: method === 'card' && !luhn(cardNumber) && 'That card number doesn’t look right',
      expiry: method === 'card' && !expiryValid(expiry) && 'Use MM/YY, not expired',
      cvc: method === 'card' && cvc.length !== cvcLength(brand) && `${cvcLength(brand)} digits`,
    },
    review: { agreed: !agreed && 'Confirm the guest accepted the policy' },
  }
  const stepErrors = [errors.stay, errors.guest, errors.payment, errors.review]
  const stepValid = (i: number) => Object.values(stepErrors[i]).every((v) => !v)
  const show = (i: number) => !!tried[i]

  function next() {
    setTried((t) => ({ ...t, [step]: true }))
    if (!stepValid(step)) return
    // Prefill the card holder from the guest name when moving to payment.
    if (step === 1 && !holder) setHolder(`${guest.firstName} ${guest.lastName}`.trim())
    if (step < STEPS.length - 1) setStep(step + 1)
    else confirm()
  }

  function confirm() {
    if (!q || !roomTypeId) return
    if (typeAvailability(store.reservations, store.housekeeping, roomTypeId, checkIn, checkOut) === 0 || (assignNow && !roomIsFree(store.reservations, roomId, checkIn, checkOut))) {
      toast({ tone: 'warning', title: 'That just got booked', body: 'Check availability on the Stay step.' })
      setStep(0)
      return
    }
    const digits = cardNumber.replace(/\D/g, '')
    const res: Reservation = {
      id: `res_${uid()}`,
      code: confirmationCode(),
      roomId: assignNow ? roomId : null,
      roomTypeId,
      checkIn,
      checkOut,
      adults,
      children,
      ratePlan,
      guest: { ...guest, pronouns, firstName: guest.firstName.trim(), lastName: guest.lastName.trim(), email: guest.email.trim() },
      payment: {
        method,
        depositPolicy: ratePlan === 'nonref' ? 'full' : deposit,
        ...(method === 'card' ? { cardBrand: brand, last4: digits.slice(-4), expiry, holder: holder.trim() } : {}),
        ...(method === 'bank' ? { reference } : {}),
      },
      payments: dueNow > 0 ? [{ id: `pay_${uid()}`, amount: dueNow, method, date: today, note: dueNow === q.total ? 'Prepaid in full' : 'Deposit · first night' }] : [],
      status: 'confirmed',
      source,
      requests,
      createdAt: today,
    }
    store.addReservation(res)
    if (bookingNote.trim()) store.addNote({ guestKey: guestKey(res.guest), reservationId: res.id, resCode: res.code, text: bookingNote.trim(), tags: noteTags })
    setDone(res)
  }

  // Esc closes, ⌘/Ctrl+Enter advances
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
      if (e.key === 'Enter' && (e.metaKey || e.ctrlKey) && !done) next()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  const setAddr = (patch: Partial<Guest['address']>) => setGuest((g) => ({ ...g, address: { ...g.address, ...patch } }))

  const summary = (
<div className="min-h-0 flex-1 overflow-y-auto p-6">
      <p className="text-xs font-medium uppercase tracking-wider text-muted">Folio preview</p>
      {roomTypeId ? (
        <div className="mt-3 flex items-center gap-3">
          <TypeSwatch typeId={roomTypeId} className="size-10 rounded-xl" />
          <div>
            <p className="font-semibold">{ROOM_TYPES[roomTypeId].name}</p>
            <p className="text-xs text-muted">{assignNow && roomId ? `Room ${ROOMS.find((r) => r.id === roomId)?.number} · ` : 'Room assigned on arrival · '}{RATE_PLANS[ratePlan].name}</p>
          </div>
        </div>
      ) : (
        <p className="mt-3 rounded-xl border border-dashed border-line p-4 text-sm text-muted">Pick a room type to see pricing.</p>
      )}
      {(guest.firstName || guest.lastName) && (
        <p className="mt-3 text-sm">
          <span className="text-muted">Guest:</span> {guest.firstName} {guest.lastName} {pronouns && <span className="text-muted">· {pronouns}</span>}
        </p>
      )}
      {q && <Folio q={q} />}
    </div>
  )

  return (
    <div className="fade-in fixed inset-0 z-50 flex items-center justify-center bg-ink/30 backdrop-blur-[2px] sm:p-4" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="pop-in flex h-dvh w-full flex-col overflow-hidden bg-paper shadow-2xl shadow-ink/20 sm:h-[min(860px,94vh)] sm:w-[min(1180px,100%)] sm:rounded-3xl">
        {/* header */}
        <div className="flex flex-wrap items-center gap-x-6 gap-y-3 border-b border-line bg-white px-4 py-3 sm:px-7 sm:py-4">
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-sage-600">{HOTEL.name}</p>
            <h2 className="font-display text-lg font-semibold sm:text-xl">New reservation</h2>
          </div>
          {!done && (
            <ol className="order-last flex w-full items-center justify-between gap-1 md:order-none md:ml-auto md:w-auto md:justify-start">
              {STEPS.map((s, i) => {
                const reachable = i <= step || STEPS.slice(0, i).every((_, j) => stepValid(j))
                return (
                  <li key={s.id} className="flex items-center">
                    <button
                      disabled={!reachable}
                      onClick={() => setStep(i)}
                      className={clsx(
                        'flex items-center gap-2 rounded-full px-2.5 py-1.5 text-sm transition sm:px-3',
                        i === step ? 'bg-mist-600 text-white' : i < step ? 'text-sage-700 hover:bg-sage-50' : 'text-muted hover:bg-mist-50',
                        !reachable && 'pointer-events-none opacity-50',
                      )}
                    >
                      <span className={clsx('flex size-5 items-center justify-center rounded-full text-[11px] font-semibold', i === step ? 'bg-white/20' : i < step ? 'bg-sage-100' : 'bg-line/70')}>
                        {i < step ? <Check className="size-3" /> : i + 1}
                      </span>
                      <span className={clsx(i !== step && 'max-sm:hidden')}>{s.label}</span>
                    </button>
                    {i < STEPS.length - 1 && <span className="mx-1 h-px w-3 bg-line sm:w-5" />}
                  </li>
                )
              })}
            </ol>
          )}
          <button onClick={onClose} className={clsx('rounded-lg p-2 text-muted hover:bg-mist-50 hover:text-ink max-md:ml-auto', done && 'ml-auto')} aria-label="Close">
            <X className="size-5" />
          </button>
        </div>

        {done ? (
          <Confirmation res={done} onClose={onClose} onOpen={() => onOpenReservation(done.id)} onEmail={() => toast({ tone: 'success', title: 'Confirmation email queued', body: `Sent to ${done.guest.email} (demo — nothing actually sends).` })} />
        ) : (
          <div className="grid min-h-0 flex-1 grid-cols-1 lg:grid-cols-[1fr_360px]">
            {/* main */}
            <div className="min-h-0 overflow-y-auto px-4 py-5 sm:px-8 sm:py-7">
              {step === 0 && (
                <div className="space-y-8">
                  <Section title="Dates & guests" icon={CalendarDays}>
                    <div className="grid grid-cols-2 gap-4 sm:grid-cols-[1fr_1fr_auto_auto]">
                      <Field label="Arrival" error={show(0) && errors.stay.dates}>
                        <Input type="date" min={today} value={checkIn} invalid={show(0) && !!errors.stay.dates} onChange={(e) => {
                          const v = e.target.value
                          setCheckIn(v)
                          if (v && checkOut <= v) setCheckOut(toISO(addDays(parseISO(v), 1)))
                        }} />
                      </Field>
                      <Field label="Departure" hint={datesValid ? `${nights} night${nights === 1 ? '' : 's'} · check-out ${HOTEL.checkOutTime}` : undefined}>
                        <Input type="date" min={checkIn} value={checkOut} invalid={show(0) && !!errors.stay.dates} onChange={(e) => setCheckOut(e.target.value)} />
                      </Field>
                      <Field label="Adults">
                        <Stepper value={adults} min={1} max={6} onChange={setAdults} />
                      </Field>
                      <Field label="Children">
                        <Stepper value={children} min={0} max={4} onChange={setChildren} />
                      </Field>
                    </div>
                  </Section>

                  <Section title="Rate plan" icon={Sparkles}>
                    <div className="grid gap-3 sm:grid-cols-3">
                      {Object.values(RATE_PLANS).map((p) => (
                        <button key={p.id} onClick={() => setRatePlan(p.id)} className={clsx('rounded-xl border p-3.5 text-left transition', ratePlan === p.id ? 'border-mist-400 bg-mist-50 ring-4 ring-mist-100' : 'border-line bg-white hover:border-mist-300')}>
                          <p className="text-sm font-semibold">{p.name}</p>
                          <p className="mt-0.5 text-xs text-muted">{p.blurb}</p>
                        </button>
                      ))}
                    </div>
                  </Section>

                  <Section title="Room type" icon={BedDouble} error={show(0) && (errors.stay.type || errors.stay.occupancy || errors.stay.room)}>
                    <div className="grid gap-3 sm:grid-cols-2">
                      {Object.values(ROOM_TYPES).map((t) => {
                        const free = availByType[t.id]
                        const tooSmall = guests > t.maxOccupancy
                        const disabled = free === 0 || tooSmall
                        const fromRate = datesValid ? quote({ roomTypeId: t.id, checkIn, checkOut, ratePlan, adults }).avgNightly : nightlyRate(t.id, parseISO(checkIn), ratePlan).rate
                        return (
                          <button
                            key={t.id}
                            disabled={disabled}
                            onClick={() => setRoomTypeId(t.id)}
                            className={clsx(
                              'group relative flex gap-4 overflow-hidden rounded-2xl border bg-white p-4 text-left transition',
                              roomTypeId === t.id ? 'border-mist-400 ring-4 ring-mist-100' : 'border-line hover:border-mist-300 hover:shadow-sm',
                              disabled && 'cursor-not-allowed opacity-50 hover:shadow-none',
                            )}
                          >
                            <div className={clsx('flex w-20 shrink-0 items-end rounded-xl bg-gradient-to-br p-2', t.swatch)}>
                              <span className="rounded-md bg-white/70 px-1.5 py-0.5 text-[10px] font-semibold tracking-wide text-ink/70">{t.id}</span>
                            </div>
                            <div className="min-w-0 flex-1">
                              <div className="flex items-start justify-between gap-2">
                                <p className="font-semibold">{t.name}</p>
                                <p className="text-right">
                                  <span className="text-lg font-semibold tabular-nums">{fmtMoney0(fromRate)}</span>
                                  <span className="block text-[11px] text-muted">avg / night</span>
                                </p>
                              </div>
                              <p className="mt-0.5 line-clamp-2 text-xs text-muted">{t.description}</p>
                              <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted">
                                <span>{t.beds}</span>
                                <span>Sleeps {t.maxOccupancy}</span>
                                <span>{t.sizeSqft} sq ft</span>
                              </div>
                              <p className={clsx('mt-2 text-xs font-medium', free === 0 ? 'text-rose-600' : free <= 2 ? 'text-amber-700' : 'text-sage-700')}>
                                {tooSmall ? `Too small for ${guests} guests` : free === 0 ? 'Sold out for these dates' : free <= 2 ? `Only ${free} left` : `${free} rooms available`}
                              </p>
                            </div>
                          </button>
                        )
                      })}
                    </div>
                  </Section>

                  {roomTypeId && availByType[roomTypeId] > 0 && (
                    <Section title="Room assignment" icon={Building2}>
                      <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-line bg-white p-3.5">
                        <input type="checkbox" className="mt-0.5 size-4 accent-mist-600" checked={assignNow} onChange={(e) => setAssignNow(e.target.checked)} />
                        <span className="text-sm">
                          <span className="font-medium">Assign a specific room now</span>
                          <span className="block text-xs text-muted">
                            Off by default: we hold a {ROOM_TYPES[roomTypeId].name} and the desk picks the room on arrival, based on what’s clean and ready.
                            Pre-assigning is a promise to the guest, so save it for real needs like accessibility or connecting rooms.
                          </span>
                        </span>
                      </label>
                      {assignNow && (
                      <div className="mt-3 flex flex-wrap gap-2">
                        {freeRoomsByType[roomTypeId].map((id) => {
                          const room = ROOMS.find((r) => r.id === id)!
                          const hk = store.housekeeping[id]
                          return (
                            <button key={id} onClick={() => setRoomId(id)} className={clsx('rounded-xl border px-3.5 py-2 text-left transition', roomId === id ? 'border-sage-400 bg-sage-50 ring-4 ring-sage-100' : 'border-line bg-white hover:border-sage-300')}>
                              <p className="text-sm font-semibold">Room {room.number}</p>
                              <p className="text-[11px] text-muted">
                                {room.view} view{checkIn === today && ` · ${hk === 'dirty' ? 'needs cleaning' : hk}`}
                              </p>
                            </button>
                          )
                        })}
                      </div>
                      )}
                      {show(0) && errors.stay.room && <p className="mt-2 text-xs text-rose-600">{errors.stay.room}</p>}
                    </Section>
                  )}

                  <Section title="Booking source" icon={Landmark}>
                    <div className="flex flex-wrap gap-2">
                      {SOURCES.map((s) => (
                        <Chip key={s} active={source === s} onClick={() => setSource(s)}>{s}</Chip>
                      ))}
                    </div>
                  </Section>
                </div>
              )}

              {step === 1 && (
                <div className="space-y-8">
                  {returning && (
                    <div className="pop-in rounded-2xl border border-mist-200 bg-mist-50/60 p-4">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-sm font-semibold">Welcome back, {returning.guest.firstName}</p>
                        <span className="text-xs text-muted">{returning.stays.length} stay{returning.stays.length > 1 ? 's' : ''} · {returning.nights} nights · {fmtMoney0(returning.spend)} lifetime</span>
                        {returning.tags.map((t) => <TagChip key={t} tag={t} size="xs" />)}
                        <Button size="sm" className="ml-auto" onClick={() => setGuest({ ...returning.guest, email: guest.email })}>Use saved details</Button>
                      </div>
                      {sortNotes(returning.notes).slice(0, 2).map((n) => (
                        <p key={n.id} className="mt-2 rounded-lg bg-white px-3 py-2 text-sm">
                          {n.tags[0] && <span className="mr-1.5" aria-hidden>{TAG_META[n.tags[0]].emoji}</span>}
                          {n.text}
                        </p>
                      ))}
                    </div>
                  )}
                  <Section title="Guest details" icon={Users}>
                    <div className="grid grid-cols-2 gap-4">
                      <Field label="First name" error={show(1) && errors.guest.firstName}>
                        <Input autoFocus value={guest.firstName} invalid={show(1) && !!errors.guest.firstName} onChange={(e) => setGuest({ ...guest, firstName: e.target.value })} placeholder="Amara" />
                      </Field>
                      <Field label="Last name" error={show(1) && errors.guest.lastName}>
                        <Input value={guest.lastName} invalid={show(1) && !!errors.guest.lastName} onChange={(e) => setGuest({ ...guest, lastName: e.target.value })} placeholder="Okafor" />
                      </Field>
                    </div>
                    <div className="mt-4">
                      <p className="mb-1.5 text-[13px] font-medium text-ink/80">Pronouns <span className="font-normal text-muted">· optional, shown to staff on arrival</span></p>
                      <div className="flex flex-wrap gap-2">
                        {PRONOUNS.map((p) => (
                          <Chip key={p} active={guest.pronouns === p} onClick={() => setGuest({ ...guest, pronouns: guest.pronouns === p ? '' : p })}>{p}</Chip>
                        ))}
                        <Chip active={guest.pronouns === '__custom'} onClick={() => setGuest({ ...guest, pronouns: '__custom' })}>Self-describe…</Chip>
                      </div>
                      {guest.pronouns === '__custom' && (
                        <Field label="" className="mt-2 max-w-xs" error={show(1) && errors.guest.pronouns}>
                          <Input autoFocus value={customPronouns} onChange={(e) => setCustomPronouns(e.target.value)} placeholder="e.g. xe/xem" />
                        </Field>
                      )}
                    </div>
                    <div className="mt-4 grid gap-4 sm:grid-cols-2">
                      <Field label="Email" error={show(1) && errors.guest.email}>
                        <Input type="email" value={guest.email} invalid={show(1) && !!errors.guest.email} onChange={(e) => setGuest({ ...guest, email: e.target.value })} placeholder="guest@example.com" />
                      </Field>
                      <Field label="Phone" error={show(1) && errors.guest.phone}>
                        <Input type="tel" value={guest.phone} invalid={show(1) && !!errors.guest.phone} onChange={(e) => setGuest({ ...guest, phone: e.target.value })} placeholder="+1 (360) 555-0123" />
                      </Field>
                    </div>
                    <label className="mt-4 flex w-fit cursor-pointer items-center gap-2 rounded-lg border border-line bg-white px-3 py-2 text-sm">
                      <input type="checkbox" className="accent-sage-600" checked={guest.vip} onChange={(e) => setGuest({ ...guest, vip: e.target.checked })} />
                      <Star className="size-4 text-amber-500" /> Mark as VIP
                    </label>
                  </Section>

                  <Section title="Address" icon={Building2}>
                    <div className="grid grid-cols-2 gap-4 sm:grid-cols-6">
                      <Field label="Country" className="col-span-2">
                        <Select value={guest.address.country} onChange={(e) => setAddr({ country: e.target.value })}>
                          {COUNTRIES.map((c) => <option key={c.code} value={c.code}>{c.name}</option>)}
                        </Select>
                      </Field>
                      <Field label="Street address" className="col-span-2 sm:col-span-4" error={show(1) && errors.guest.line1}>
                        <Input value={guest.address.line1} invalid={show(1) && !!errors.guest.line1} onChange={(e) => setAddr({ line1: e.target.value })} placeholder="1200 Water St" />
                      </Field>
                      <Field label="Apt, suite (optional)" className="col-span-2">
                        <Input value={guest.address.line2} onChange={(e) => setAddr({ line2: e.target.value })} />
                      </Field>
                      <Field label="City" className="col-span-2" error={show(1) && errors.guest.city}>
                        <Input value={guest.address.city} invalid={show(1) && !!errors.guest.city} onChange={(e) => setAddr({ city: e.target.value })} />
                      </Field>
                      <Field label={country.region} className="col-span-1">
                        <Input value={guest.address.region} onChange={(e) => setAddr({ region: e.target.value })} />
                      </Field>
                      <Field label={country.postal} className="col-span-1">
                        <Input value={guest.address.postal} onChange={(e) => setAddr({ postal: e.target.value })} />
                      </Field>
                    </div>
                  </Section>

                  <Section title="Special requests" icon={Mail}>
                    <textarea value={requests} onChange={(e) => setRequests(e.target.value)} rows={3} placeholder="Early check-in, accessibility needs, celebrating something…" className="w-full rounded-lg border border-line bg-white p-3 text-sm outline-none focus:border-mist-400 focus:ring-4 focus:ring-mist-100" />
                    <div className="mt-2 flex flex-wrap gap-2">
                      {['Early check-in', 'Late arrival', 'Accessible room', 'Crib needed', 'Anniversary', 'Travelling with a pet'].map((s) => (
                        <button key={s} onClick={() => setRequests((r) => (r ? `${r}, ${s.toLowerCase()}` : s))} className="rounded-full border border-dashed border-line px-2.5 py-1 text-xs text-muted hover:border-sage-300 hover:text-sage-700">
                          + {s}
                        </button>
                      ))}
                    </div>
                  </Section>
                </div>
              )}

              {step === 2 && (
                <div className="space-y-8">
                  <Section title="Payment method" icon={Wallet}>
                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                      {([
                        ['card', 'Credit card', CreditCard],
                        ['cash', 'Cash', Wallet],
                        ['bank', 'Bank transfer', Landmark],
                        ['property', 'Pay at property', Building2],
                      ] as const).map(([id, label, Icon]) => (
                        <button key={id} onClick={() => setMethod(id)} className={clsx('flex flex-col items-start gap-2 rounded-xl border p-3.5 text-left transition', method === id ? 'border-mist-400 bg-mist-50 ring-4 ring-mist-100' : 'border-line bg-white hover:border-mist-300')}>
                          <Icon className="size-5 text-mist-600" />
                          <span className="text-sm font-medium">{label}</span>
                        </button>
                      ))}
                    </div>
                  </Section>

                  {method === 'card' && (
                    <Section title="Card details" icon={Lock}>
                      <div className="grid gap-6 lg:grid-cols-[1fr_300px] lg:gap-8">
                        <div className="grid grid-cols-2 gap-4">
                          <Field label="Name on card" className="col-span-2" error={show(2) && errors.payment.holder}>
                            <Input value={holder} invalid={show(2) && !!errors.payment.holder} onChange={(e) => setHolder(e.target.value)} placeholder={`${guest.firstName} ${guest.lastName}`.trim() || 'Full name'} />
                          </Field>
                          <Field label="Card number" className="col-span-2" error={show(2) && errors.payment.number} hint={<>Demo only. Try <button type="button" className="font-medium text-mist-700 underline decoration-dotted" onClick={() => setCardNumber('4242 4242 4242 4242')}>4242 4242 4242 4242</button></>}>
                            <div className="relative">
                              <Input inputMode="numeric" autoComplete="off" value={cardNumber} invalid={show(2) && !!errors.payment.number} onChange={(e) => setCardNumber(formatCardNumber(e.target.value))} placeholder="1234 5678 9012 3456" className="pr-28 tabular-nums" />
                              <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-medium text-muted">
                                {brand !== 'unknown' && BRAND_LABEL[brand]}
                                {luhn(cardNumber) && <Check className="ml-1 inline size-3.5 text-sage-600" />}
                              </span>
                            </div>
                          </Field>
                          <Field label="Expiry" error={show(2) && errors.payment.expiry}>
                            <Input inputMode="numeric" value={expiry} invalid={show(2) && !!errors.payment.expiry} onChange={(e) => setExpiry(formatExpiry(e.target.value))} placeholder="MM/YY" />
                          </Field>
                          <Field label="Security code" error={show(2) && errors.payment.cvc}>
                            <Input inputMode="numeric" type="password" autoComplete="off" value={cvc} invalid={show(2) && !!errors.payment.cvc} onChange={(e) => setCvc(e.target.value.replace(/\D/g, '').slice(0, cvcLength(brand)))} placeholder={brand === 'amex' ? '4 digits' : '3 digits'} />
                          </Field>
                          <p className="col-span-2 flex items-center gap-1.5 text-xs text-muted">
                            <Lock className="size-3.5" /> Only the brand, last four digits and expiry are saved. The full number and security code are never stored.
                          </p>
                        </div>
                        <CardPreview number={cardNumber} holder={holder} expiry={expiry} brand={brand} />
                      </div>
                    </Section>
                  )}

                  {method === 'bank' && (
                    <Section title="Bank transfer" icon={Landmark}>
                      <div className="grid grid-cols-2 gap-6">
                        <div className="rounded-xl border border-line bg-white p-4 text-sm">
                          <p className="font-medium">Send transfer to</p>
                          <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-muted">
                            <dt>Account</dt><dd className="text-ink">Sage Harbor Hospitality LLC</dd>
                            <dt>Routing</dt><dd className="tabular-nums text-ink">125 000 024</dd>
                            <dt>Account #</dt><dd className="tabular-nums text-ink">•••• 4417</dd>
                          </dl>
                        </div>
                        <Field label="Transfer reference (optional)" hint="Usually the confirmation code, added after booking.">
                          <Input value={reference} onChange={(e) => setReference(e.target.value)} placeholder="e.g. SH-7K4Q2" />
                        </Field>
                      </div>
                    </Section>
                  )}

                  {method === 'cash' && <Note>Cash is collected at the front desk. Any deposit below is recorded as received now.</Note>}
                  {method === 'property' && <Note>Nothing is charged now. The full balance is due at check-in, and a card is held for incidentals.</Note>}

                  {method !== 'property' && (
                    <Section title="Collect now" icon={Sparkles}>
                      {ratePlan === 'nonref' ? (
                        <Note>Advance Saver is non-refundable, so the full stay ({q ? fmtMoney(q.total) : '—'}) is charged now.</Note>
                      ) : (
                        <div className="grid gap-3 sm:grid-cols-3">
                          {([
                            ['none', 'Nothing now', 'Guarantee only'],
                            ['first', 'First night', q ? fmtMoney(depositDue(q, 'first', ratePlan)) : ''],
                            ['full', 'Full stay', q ? fmtMoney(q.total) : ''],
                          ] as const).map(([id, label, sub]) => (
                            <button key={id} onClick={() => setDeposit(id)} className={clsx('rounded-xl border p-3.5 text-left transition', deposit === id ? 'border-sage-400 bg-sage-50 ring-4 ring-sage-100' : 'border-line bg-white hover:border-sage-300')}>
                              <p className="text-sm font-semibold">{label}</p>
                              <p className="text-xs text-muted tabular-nums">{sub}</p>
                            </button>
                          ))}
                        </div>
                      )}
                    </Section>
                  )}
                </div>
              )}

              {step === 3 && q && roomTypeId && (
                <div className="space-y-6">
                  <Section title="Review the booking" icon={Check}>
                    <div className="grid gap-4 sm:grid-cols-2">
                      <ReviewBlock title="Stay" onEdit={() => setStep(0)}>
                        <p className="font-medium">{fmtDate(checkIn)} → {fmtDate(checkOut)}</p>
                        <p>{q.nightCount} nights · {adults} adult{adults > 1 ? 's' : ''}{children ? ` · ${children} child${children > 1 ? 'ren' : ''}` : ''}</p>
                        <p>{ROOM_TYPES[roomTypeId].name} · {assignNow && roomId ? `Room ${ROOMS.find((r) => r.id === roomId)?.number}` : 'room assigned on arrival'}</p>
                        <p>{RATE_PLANS[ratePlan].name} · via {source}</p>
                      </ReviewBlock>
                      <ReviewBlock title="Guest" onEdit={() => setStep(1)}>
                        <p className="font-medium">{guest.firstName} {guest.lastName} {pronouns && <span className="font-normal text-muted">({pronouns})</span>} {guest.vip && <Star className="inline size-3.5 fill-amber-400 text-amber-500" />}</p>
                        <p>{guest.email}</p>
                        <p>{guest.phone}</p>
                        <p>{[guest.address.line1, guest.address.city, guest.address.region, country.name].filter(Boolean).join(', ')}</p>
                      </ReviewBlock>
                      <ReviewBlock title="Payment" onEdit={() => setStep(2)}>
                        <p className="font-medium">
                          {method === 'card' ? `${BRAND_LABEL[brand]} •••• ${cardNumber.replace(/\D/g, '').slice(-4)}` : method === 'cash' ? 'Cash' : method === 'bank' ? 'Bank transfer' : 'Pay at property'}
                        </p>
                        <p>{dueNow > 0 ? `${fmtMoney(dueNow)} collected now` : 'Nothing collected now'}</p>
                        <p>Balance at check-in: {fmtMoney(q.total - dueNow)}</p>
                      </ReviewBlock>
                      <ReviewBlock title="Requests" onEdit={() => setStep(1)}>
                        <p>{requests || <span className="text-muted">None</span>}</p>
                      </ReviewBlock>
                    </div>
                  </Section>
                  <Section title="Booking note (internal)" icon={Mail}>
                    <textarea value={bookingNote} onChange={(e) => setBookingNote(e.target.value)} rows={2} placeholder="Anything the team should know: how the call went, promises made, things to watch for…" className="w-full rounded-lg border border-line bg-white p-3 text-sm outline-none focus:border-mist-400 focus:ring-4 focus:ring-mist-100" />
                    <div className="mt-2"><TagPicker value={noteTags} onChange={setNoteTags} /></div>
                    <p className="mt-1.5 text-xs text-muted">Saved to the guest’s profile, so it follows them to future stays. Guests never see it.</p>
                  </Section>
                  <div className="rounded-xl border border-line bg-white p-4 text-sm">
                    <p className="font-medium">Cancellation policy · {RATE_PLANS[ratePlan].name}</p>
                    <p className="mt-1 text-muted">{RATE_PLANS[ratePlan].policy}</p>
                    <label className="mt-3 flex cursor-pointer items-center gap-2">
                      <input type="checkbox" className="size-4 accent-sage-600" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} />
                      The guest has accepted this policy and the total below.
                    </label>
                    {show(3) && errors.review.agreed && <p className="mt-1 text-xs text-rose-600">{errors.review.agreed}</p>}
                  </div>
                </div>
              )}
            </div>

            {/* summary */}
            <aside className="hidden min-h-0 flex-col border-l border-line bg-white lg:flex">
              {summary}
              {q && (
                <div className="border-t border-line bg-sage-50/60 p-6">
                  <div className="flex items-baseline justify-between">
                    <span className="text-sm text-muted">Total</span>
                    <span className="text-2xl font-semibold tabular-nums">{fmtMoney(q.total)}</span>
                  </div>
                  {step >= 2 && (
                    <div className="mt-1 flex items-baseline justify-between text-sm">
                      <span className="text-muted">Due now</span>
                      <span className="font-medium tabular-nums">{fmtMoney(dueNow)}</span>
                    </div>
                  )}
                </div>
              )}
            </aside>
          </div>
        )}

        {/* phone: folio total with an expandable breakdown */}
        {!done && q && (
          <div className="border-t border-line bg-sage-50/70 lg:hidden">
            {folioOpen && <div className="max-h-[45dvh] overflow-y-auto border-b border-line bg-white">{summary}</div>}
            <button onClick={() => setFolioOpen(!folioOpen)} className="flex w-full items-center gap-3 px-4 py-2.5 text-left">
              <span className="text-xs font-medium text-mist-700">{folioOpen ? 'Hide folio' : 'View folio'}</span>
              {step >= 2 && <span className="text-xs text-muted">Due now <b className="tabular-nums text-ink">{fmtMoney(dueNow)}</b></span>}
              <span className="ml-auto text-lg font-semibold tabular-nums">{fmtMoney(q.total)}</span>
            </button>
          </div>
        )}

        {/* footer */}
        {!done && (
          <div className="flex items-center gap-3 border-t border-line bg-white px-4 py-3 sm:px-7 sm:py-3.5">
            <Button variant="ghost" onClick={() => (step === 0 ? onClose() : setStep(step - 1))}>
              <ArrowLeft className="size-4" /> {step === 0 ? 'Cancel' : 'Back'}
            </Button>
            <span className="ml-auto hidden text-xs text-muted sm:inline">⌘ / Ctrl + Enter to continue</span>
            <Button className="max-sm:ml-auto" variant={step === STEPS.length - 1 ? 'sage' : 'primary'} onClick={next}>
              {step === STEPS.length - 1 ? (<><Check className="size-4" /> Confirm reservation</>) : (<>Continue <ArrowRight className="size-4" /></>)}
            </Button>
          </div>
        )}
      </div>
    </div>
  )
}

export function Folio({ q }: { q: Quote }) {
  const [open, setOpen] = useState(q.nights.length <= 4)
  return (
    <div className="mt-5 space-y-4 text-sm">
      <div>
        <button className="flex w-full items-center justify-between font-medium" onClick={() => setOpen(!open)}>
          <span>Room · {q.nightCount} night{q.nightCount === 1 ? '' : 's'}</span>
          <span className="tabular-nums">{fmtMoney(q.roomSubtotal)}</span>
        </button>
        {open ? (
          <ul className="mt-2 space-y-1 border-l-2 border-mist-100 pl-3">
            {q.nights.map((n) => (
              <li key={n.date} className="flex justify-between text-[13px] text-muted">
                <span>
                  {fmtDate(n.date)}
                  {n.weekend && <span className="ml-1.5 rounded bg-mist-50 px-1 py-px text-[10px] font-medium text-mist-700">weekend</span>}
                </span>
                <span className="tabular-nums">{fmtMoney(n.rate)}</span>
              </li>
            ))}
          </ul>
        ) : (
          <button onClick={() => setOpen(true)} className="mt-1 text-xs text-mist-700 hover:underline">Show nightly rates · avg {fmtMoney(q.avgNightly)}</button>
        )}
      </div>
      {q.fees.length > 0 && (
        <div className="space-y-1">
          {q.fees.map((f) => (
            <div key={f.label} className="flex justify-between text-[13px]">
              <span className="text-muted">{f.label}</span>
              <span className="tabular-nums">{fmtMoney(f.amount)}</span>
            </div>
          ))}
        </div>
      )}
      <div className="space-y-1 border-t border-dashed border-line pt-3">
        <div className="flex justify-between text-[13px]">
          <span className="text-muted">Subtotal</span>
          <span className="tabular-nums">{fmtMoney(q.taxable)}</span>
        </div>
        {q.taxes.map((t) => (
          <div key={t.label} className="flex justify-between text-[13px]">
            <span className="text-muted">{t.label} ({(t.rate * 100).toFixed(1).replace(/\.0$/, '')}%)</span>
            <span className="tabular-nums">{fmtMoney(t.amount)}</span>
          </div>
        ))}
      </div>
    </div>
  )
}

function CardPreview({ number, holder, expiry, brand }: { number: string; holder: string; expiry: string; brand: ReturnType<typeof detectBrand> }) {
  const digits = number.replace(/\D/g, '')
  const len = brand === 'amex' ? 15 : 16
  const padded = (digits + '•'.repeat(len)).slice(0, len)
  let i = 0
  const shown = (brand === 'amex' ? [4, 6, 5] : [4, 4, 4, 4]).map((g) => padded.slice(i, (i += g))).join(' ')
  return (
    <div className={clsx('relative aspect-[1.586] w-full overflow-hidden rounded-2xl bg-gradient-to-br p-5 text-white shadow-xl shadow-ink/20 transition-all duration-500', BRAND_GRADIENT[brand])}>
      <div className="absolute -right-10 -top-16 size-48 rounded-full bg-white/10" />
      <div className="absolute -bottom-20 -left-6 size-48 rounded-full bg-white/5" />
      <div className="relative flex h-full flex-col">
        <div className="flex items-center justify-between">
          <div className="h-7 w-10 rounded-md bg-gradient-to-br from-amber-100 to-amber-300/80" />
          <span className="text-sm font-semibold tracking-wide">{BRAND_LABEL[brand]}</span>
        </div>
        <p className="mt-auto font-mono text-lg tracking-widest tabular-nums">{shown}</p>
        <div className="mt-3 flex justify-between text-[11px] uppercase tracking-wider text-white/80">
          <span className="truncate pr-4">{holder || 'Card holder'}</span>
          <span>{expiry || 'MM/YY'}</span>
        </div>
      </div>
    </div>
  )
}

function Confirmation({ res, onClose, onOpen, onEmail }: { res: Reservation; onClose: () => void; onOpen: () => void; onEmail: () => void }) {
  const q = quote(res)
  const room = res.roomId ? ROOMS.find((r) => r.id === res.roomId) : undefined
  return (
    <div className="flex flex-1 items-center justify-center overflow-y-auto p-8">
      <div className="w-full max-w-lg text-center">
        <div className="mx-auto flex size-16 items-center justify-center rounded-full bg-sage-100">
          <svg viewBox="0 0 24 24" className="size-8 text-sage-600" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <path className="draw-check" d="M5 12.5l4.5 4.5L19 7.5" />
          </svg>
        </div>
        <h3 className="mt-5 font-display text-2xl font-semibold">Reservation confirmed</h3>
        <p className="mt-1 text-muted">
          {res.guest.firstName} {res.guest.lastName} is booked into {room ? `Room ${room.number}` : `a ${ROOM_TYPES[res.roomTypeId].name}`}.{!room && ' The desk assigns the room on arrival.'}
        </p>
        <div className="mt-6 rounded-2xl border border-line bg-white p-5 text-left text-sm">
          <div className="flex items-center justify-between border-b border-dashed border-line pb-3">
            <span className="text-muted">Confirmation code</span>
            <span className="font-mono text-base font-semibold tracking-wider text-mist-700">{res.code}</span>
          </div>
          <dl className="mt-3 grid grid-cols-2 gap-y-2">
            <dt className="text-muted">Stay</dt>
            <dd className="text-right">{fmtDate(res.checkIn, 'MMM d')} – {fmtDate(res.checkOut, 'MMM d')} · {q.nightCount} nights</dd>
            <dt className="text-muted">Room</dt>
            <dd className="text-right">{ROOM_TYPES[res.roomTypeId].name}</dd>
            <dt className="text-muted">Total</dt>
            <dd className="text-right font-semibold tabular-nums">{fmtMoney(q.total)}</dd>
            <dt className="text-muted">Paid</dt>
            <dd className="text-right tabular-nums">{fmtMoney(res.payments.reduce((s, p) => s + p.amount, 0))}</dd>
          </dl>
        </div>
        <div className="mt-6 flex justify-center gap-3">
          <Button onClick={onEmail}><Mail className="size-4" /> Email confirmation</Button>
          <Button onClick={onOpen}>Open reservation</Button>
          <Button variant="primary" onClick={onClose}>Done</Button>
        </div>
      </div>
    </div>
  )
}

function Section({ title, icon: Icon, children, error }: { title: string; icon: typeof Users; children: ReactNode; error?: string | false | null | 0 }) {
  return (
    <section>
      <div className="mb-3 flex items-center gap-2">
        <span className="flex size-7 items-center justify-center rounded-lg bg-mist-50 text-mist-600"><Icon className="size-4" /></span>
        <h3 className="text-[15px] font-semibold">{title}</h3>
        {error && <span className="ml-2 text-xs text-rose-600">{error}</span>}
      </div>
      {children}
    </section>
  )
}

function Stepper({ value, min, max, onChange }: { value: number; min: number; max: number; onChange: (n: number) => void }) {
  return (
    <div className="flex h-10 items-center rounded-lg border border-line bg-white">
      <button className="px-2.5 text-muted hover:text-ink disabled:opacity-30" disabled={value <= min} onClick={() => onChange(value - 1)} aria-label="Decrease"><Minus className="size-4" /></button>
      <span className="w-6 text-center text-sm font-medium tabular-nums">{value}</span>
      <button className="px-2.5 text-muted hover:text-ink disabled:opacity-30" disabled={value >= max} onClick={() => onChange(value + 1)} aria-label="Increase"><Plus className="size-4" /></button>
    </div>
  )
}

function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button onClick={onClick} className={clsx('rounded-full border px-3 py-1.5 text-sm transition', active ? 'border-sage-500 bg-sage-600 text-white' : 'border-line bg-white text-ink hover:border-sage-300')}>
      {children}
    </button>
  )
}

function Note({ children }: { children: ReactNode }) {
  return <p className="rounded-xl border border-mist-100 bg-mist-50 px-4 py-3 text-sm text-mist-800">{children}</p>
}

function ReviewBlock({ title, onEdit, children }: { title: string; onEdit: () => void; children: ReactNode }) {
  return (
    <div className="rounded-xl border border-line bg-white p-4 text-sm">
      <div className="mb-2 flex items-center justify-between">
        <p className="text-xs font-medium uppercase tracking-wider text-muted">{title}</p>
        <button onClick={onEdit} className="text-xs font-medium text-mist-700 hover:underline">Edit</button>
      </div>
      <div className="space-y-0.5 text-ink/90">{children}</div>
    </div>
  )
}
