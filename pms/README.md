# Tidewater PMS

Front-desk property management for **Sage Harbor Inn**, a fictional 23-room boutique hotel.

## Features

- **Dashboard**: occupancy, ADR, RevPAR, 7-day pickup, a 14-day forecast, housekeeping summary, and today's arrivals and departures with progress bars.
- **Calendar (tape chart)**: rooms × days grouped by room type, with nightly availability and rates, a daily occupancy strip, and status-coloured booking bars that run mid-day to mid-day. **Drag across empty nights to start a booking** for that room and those dates.
- **New reservation**, in four validated steps with a live folio:
  1. *Stay*: dates, guests, rate plan (Flexible / Advance Saver / B&B), room type with live availability, room assignment, booking source
  2. *Guest*: name, pronouns (preset or self-described), contact details, VIP flag, an address whose labels follow the country, special requests
  3. *Payment*: card (brand detection, Luhn check, expiry check, live card preview), cash, bank transfer, or pay at property, plus the deposit to collect now
  4. *Review*: summary with edit links and policy acceptance, then a confirmation code
- **Reservation drawer**: check in (warns if the room isn't clean), check out and settle the balance, collect payment, cancel (shows the policy), resend confirmation.
- **Reservations list**: tabs, search, CSV export.
- **Rooms & housekeeping**: one-tap status changes; check-out marks the room dirty.
- **Command palette** (⌘/Ctrl + K) and the **N** shortcut for a new reservation.

## Business rules (single source: `src/data/hotel.ts`)

| Rule | Value |
| --- | --- |
| Weekend uplift (Fri & Sat nights) | +15% |
| Advance Saver | −10%, non-refundable, charged in full |
| Bed & Breakfast | +$18 per adult per night |
| Extra adult (beyond 2) | +$25 per night |
| Amenity fee | $12 per night |
| Lodging tax | 6% of room + fees |
| State & local sales tax | 9.1% of room + fees |
| First-night deposit | first night's rate + taxes |

## Notes

- Card data: only brand, last four and expiry are stored. The full number and security code are never kept.
- Stack: React 19, TypeScript, Vite, Tailwind CSS v4, date-fns, lucide icons.
