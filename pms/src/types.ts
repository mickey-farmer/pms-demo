export type RoomTypeId = 'QN' | 'KG' | 'DQ' | 'STE'

export interface RoomType {
  id: RoomTypeId
  name: string
  description: string
  baseRate: number
  maxOccupancy: number
  beds: string
  sizeSqft: number
  amenities: string[]
  /** tailwind gradient classes used for the room-type swatch */
  swatch: string
}

export type Housekeeping = 'clean' | 'dirty' | 'inspected' | 'out_of_order'

export interface Room {
  id: string
  number: string
  typeId: RoomTypeId
  floor: number
  view: string
}

export type ResStatus = 'confirmed' | 'checked_in' | 'checked_out' | 'cancelled'
export type RatePlanId = 'flex' | 'nonref' | 'bb'
export type PaymentMethod = 'card' | 'cash' | 'bank' | 'property'
export type DepositPolicy = 'none' | 'first' | 'full'
export type Source = 'Direct' | 'Phone' | 'Walk-in' | 'Booking.com' | 'Expedia' | 'Airbnb'

export interface Address {
  line1: string
  line2: string
  city: string
  region: string
  postal: string
  country: string
}

export interface Guest {
  firstName: string
  lastName: string
  pronouns: string
  email: string
  phone: string
  address: Address
  vip: boolean
}

/** We never persist a full PAN or CVC: only brand, last four and expiry. */
export interface PaymentInfo {
  method: PaymentMethod
  depositPolicy: DepositPolicy
  cardBrand?: CardBrand
  last4?: string
  expiry?: string
  holder?: string
  reference?: string
}

export type CardBrand = 'visa' | 'mastercard' | 'amex' | 'discover' | 'unknown'

export interface Payment {
  id: string
  amount: number
  method: PaymentMethod
  date: string
  note: string
}

export interface Reservation {
  id: string
  code: string
  /** null until the front desk assigns a room (normally at check-in) */
  roomId: string | null
  roomTypeId: RoomTypeId
  checkIn: string // yyyy-MM-dd
  checkOut: string // yyyy-MM-dd
  adults: number
  children: number
  ratePlan: RatePlanId
  guest: Guest
  payment: PaymentInfo
  payments: Payment[]
  status: ResStatus
  source: Source
  requests: string
  createdAt: string
  /** room rate per night (Flexible-plan equivalent) locked in when a rate changed after booking */
  lockedRates?: Record<string, number>
}

/** Rate management: a manual override of a room type's rate for one night. */
export interface RateChange {
  id: string
  typeId: RoomTypeId
  dates: string[]
  from: number[]
  to: number
  reason: string
  by: string
  at: string // ISO timestamp
}

export interface HkEvent {
  id: string
  roomId: string
  from: Housekeeping
  to: Housekeeping
  reason?: string
  by: string
  at: string
}

export type NoteTag = 'great' | 'preference' | 'accessibility' | 'issue' | 'caution' | 'billing'

/** Notes belong to the guest profile, and remember the stay they were written on. */
export interface GuestNote {
  id: string
  guestKey: string
  reservationId?: string
  resCode?: string
  text: string
  tags: NoteTag[]
  pinned?: boolean
  by: string
  at: string
}
