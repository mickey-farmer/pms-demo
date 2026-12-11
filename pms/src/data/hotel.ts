import type { RatePlanId, Room, RoomType, RoomTypeId, Source } from '../types'

export const HOTEL = {
  name: 'Sage Harbor Inn',
  tagline: 'Boutique hotel',
  city: 'Port Townsend, WA',
  checkInTime: '3:00 PM',
  checkOutTime: '11:00 AM',
  currency: 'USD',
}

export const ROOM_TYPES: Record<RoomTypeId, RoomType> = {
  QN: {
    id: 'QN',
    name: 'Garden Queen',
    description: 'A calm ground-floor room opening onto the herb garden.',
    baseRate: 149,
    maxOccupancy: 2,
    beds: '1 Queen',
    sizeSqft: 260,
    amenities: ['Garden patio', 'Rain shower', 'Wi-Fi'],
    swatch: 'from-sage-200 to-sage-300',
  },
  KG: {
    id: 'KG',
    name: 'Harbor King',
    description: 'Bright king room with a window seat over the marina.',
    baseRate: 189,
    maxOccupancy: 2,
    beds: '1 King',
    sizeSqft: 310,
    amenities: ['Harbor view', 'Espresso machine', 'Wi-Fi'],
    swatch: 'from-mist-200 to-mist-300',
  },
  DQ: {
    id: 'DQ',
    name: 'Sage Double Queen',
    description: 'Room for the whole crew: two queens and a reading nook.',
    baseRate: 219,
    maxOccupancy: 4,
    beds: '2 Queens',
    sizeSqft: 380,
    amenities: ['Sofa bed', 'Mini fridge', 'Wi-Fi'],
    swatch: 'from-sage-100 to-mist-200',
  },
  STE: {
    id: 'STE',
    name: 'Lighthouse Suite',
    description: 'Top-floor suite with a soaking tub and wraparound views.',
    baseRate: 349,
    maxOccupancy: 4,
    beds: '1 King + sofa bed',
    sizeSqft: 620,
    amenities: ['Soaking tub', 'Private balcony', 'Welcome amenity'],
    swatch: 'from-mist-300 to-sage-300',
  },
}

const r = (number: string, typeId: RoomTypeId, view: string): Room => ({
  id: `R${number}`,
  number,
  typeId,
  floor: Number(number[0]),
  view,
})

export const ROOMS: Room[] = [
  r('101', 'QN', 'Garden'),
  r('102', 'QN', 'Garden'),
  r('103', 'QN', 'Garden'),
  r('104', 'QN', 'Garden'),
  r('105', 'QN', 'Courtyard'),
  r('106', 'QN', 'Courtyard'),
  r('107', 'KG', 'Harbor'),
  r('108', 'KG', 'Harbor'),
  r('201', 'KG', 'Harbor'),
  r('202', 'KG', 'Harbor'),
  r('203', 'KG', 'Harbor'),
  r('204', 'KG', 'Town'),
  r('205', 'DQ', 'Town'),
  r('206', 'DQ', 'Town'),
  r('207', 'DQ', 'Garden'),
  r('208', 'DQ', 'Garden'),
  r('209', 'DQ', 'Harbor'),
  r('210', 'DQ', 'Harbor'),
  r('211', 'KG', 'Harbor'),
  r('212', 'KG', 'Town'),
  r('301', 'STE', 'Panoramic'),
  r('302', 'STE', 'Panoramic'),
  r('303', 'STE', 'Harbor'),
]

export const ROOM_BY_ID = Object.fromEntries(ROOMS.map((x) => [x.id, x])) as Record<string, Room>

export interface RatePlan {
  id: RatePlanId
  name: string
  blurb: string
  /** multiplier applied to the nightly room rate */
  multiplier: number
  /** flat per-adult, per-night add-on */
  perAdultAddOn: number
  policy: string
}

export const RATE_PLANS: Record<RatePlanId, RatePlan> = {
  flex: {
    id: 'flex',
    name: 'Flexible',
    blurb: 'Free cancellation up to 48h before arrival',
    multiplier: 1,
    perAdultAddOn: 0,
    policy: 'Free cancellation until 48 hours before arrival. After that, the first night is charged.',
  },
  nonref: {
    id: 'nonref',
    name: 'Advance Saver',
    blurb: '10% off · non-refundable',
    multiplier: 0.9,
    perAdultAddOn: 0,
    policy: 'Non-refundable. The full stay is charged at booking and cannot be cancelled or changed.',
  },
  bb: {
    id: 'bb',
    name: 'Bed & Breakfast',
    blurb: 'Flexible + breakfast for each adult',
    multiplier: 1,
    perAdultAddOn: 18,
    policy: 'Free cancellation until 48 hours before arrival. Breakfast served 7–10:30 AM in the Galley.',
  },
}

export const PRICING = {
  /** Friday and Saturday nights */
  weekendUplift: 0.15,
  /** each adult beyond two, per night */
  extraAdultFee: 25,
  /** amenity fee per night (Wi-Fi, bikes, parking) */
  amenityFee: 12,
  taxes: [
    { id: 'lodging', label: 'Lodging tax', rate: 0.06 },
    { id: 'sales', label: 'State & local sales tax', rate: 0.091 },
  ],
}

export const SOURCES: Source[] = ['Direct', 'Phone', 'Walk-in', 'Booking.com', 'Expedia', 'Airbnb']

export const PRONOUNS = ['she/her', 'he/him', 'they/them', 'she/they', 'he/they', 'ze/zir', 'Prefer not to say']

export const COUNTRIES: { code: string; name: string; region: string; postal: string }[] = [
  { code: 'US', name: 'United States', region: 'State', postal: 'ZIP code' },
  { code: 'CA', name: 'Canada', region: 'Province', postal: 'Postal code' },
  { code: 'MX', name: 'Mexico', region: 'State', postal: 'Código postal' },
  { code: 'GB', name: 'United Kingdom', region: 'County', postal: 'Postcode' },
  { code: 'IE', name: 'Ireland', region: 'County', postal: 'Eircode' },
  { code: 'DE', name: 'Germany', region: 'State', postal: 'Postleitzahl' },
  { code: 'FR', name: 'France', region: 'Region', postal: 'Code postal' },
  { code: 'ES', name: 'Spain', region: 'Province', postal: 'Código postal' },
  { code: 'PT', name: 'Portugal', region: 'District', postal: 'Código postal' },
  { code: 'BR', name: 'Brazil', region: 'State', postal: 'CEP' },
  { code: 'TH', name: 'Thailand', region: 'Province', postal: 'Postal code' },
  { code: 'JP', name: 'Japan', region: 'Prefecture', postal: 'Postal code' },
  { code: 'AU', name: 'Australia', region: 'State', postal: 'Postcode' },
]
