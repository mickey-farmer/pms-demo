import type { Badge, Lesson, Module, Path, Question } from '../types'

/*
 * Front Desk Academy curriculum.
 * Every lesson cites the knowledge-base articles it was built from (kb: [...]),
 * so the content has one source: the Notion Knowledge Hub.
 * "Standardize the repeatable, personalize the meaningful": lessons are shared
 * across role paths, and each path picks the modules its role needs.
 */

export const LESSONS: Lesson[] = [
  // ───────────────────────── Getting started
  {
    id: 'tour',
    title: 'Your first look at Tidewater',
    summary: 'Find your way around the PMS and learn the two shortcuts you’ll use all day.',
    minutes: 4,
    kind: 'read',
    kb: ['TWKB-15', 'TWKB-14'],
    blocks: [
      { kind: 'text', body: 'Tidewater is the property management system (PMS) we run Sage Harbor Inn on: 23 rooms across four room types. Everything a front desk shift needs is on **four screens** in the sidebar.' },
      {
        kind: 'table',
        head: ['Screen', 'Use it for'],
        rows: [
          ['Dashboard', 'Today at a glance: occupancy, arrivals, departures, rooms to clean'],
          ['Calendar', 'Who is in which room on which night, and booking by dragging'],
          ['Reservations', 'Searching, filtering and exporting every booking'],
          ['Rooms', 'Housekeeping status for every room'],
        ],
      },
      { kind: 'callout', tone: 'tip', title: 'Two shortcuts worth learning on day one', body: '**N** starts a new reservation from anywhere. **⌘/Ctrl + K** searches guests, confirmation codes and rooms, and can jump to any screen.' },
      { kind: 'check', q: { id: 'c-tour-1', prompt: 'A guest calls and gives you their confirmation code. What’s the fastest way to find their booking?', options: ['Scroll the Calendar until you spot it', 'Press ⌘/Ctrl + K and type the code', 'Open Rooms and check each card', 'Export the reservations CSV'], answer: 1, explain: 'The command palette searches names, codes and room numbers from any screen.' } },
      { kind: 'sandbox', title: 'Try it in the PMS', body: 'Open the PMS, press ⌘/Ctrl + K and search for any surname you see on the Dashboard.', view: 'dashboard' },
    ],
  },
  {
    id: 'calendar',
    title: 'Reading the tape chart',
    summary: 'Read who’s where at a glance, and book straight from the grid.',
    minutes: 5,
    kind: 'read',
    kb: ['TWKB-7'],
    blocks: [
      { kind: 'text', body: 'The **Calendar** (hoteliers call it a tape chart) has a row for every room and a column for every night. Each **bar** is a booking. Click one to open it.' },
      {
        kind: 'table',
        head: ['You see', 'It means'],
        rows: [
          ['Blue bar', 'Confirmed: not arrived yet'],
          ['Green bar', 'In house'],
          ['Grey bar', 'Checked out'],
          ['⭐ on a bar', 'VIP guest'],
          ['Orange dot by a room', 'Room is dirty'],
          ['Pink row, red dot', 'Out of order: can’t be sold'],
        ],
      },
      { kind: 'callout', tone: 'info', title: 'Why the bars start halfway through a day', body: 'Bars run from **mid-day of arrival** to **mid-day of departure**. A guest leaving on the 14th and another arriving on the 14th share the day without overlapping. That’s a normal room turn.' },
      { kind: 'check', q: { id: 'c-cal-1', prompt: 'Room 104 shows a green bar ending on Thursday and a blue bar starting on Thursday. What’s happening?', options: ['It’s double-booked', 'An in-house guest leaves Thursday and a new guest arrives Thursday', 'Both guests are in house', 'The room is out of order'], answer: 1, explain: 'Green = in house, blue = confirmed. Bars meet at mid-day, so this is a same-day turn, not a clash.' } },
      { kind: 'text', body: '**Drag to book:** click and drag across empty nights in a room’s row. When you let go, the booking flow opens with that room and those dates filled in.' },
      { kind: 'sandbox', title: 'Try it in the PMS', body: 'On the Calendar, drag across two empty nights next week, look at what the booking flow fills in, then close it.', view: 'calendar' },
    ],
  },

  // ───────────────────────── Reservations
  {
    id: 'booking',
    title: 'Making a reservation, step by step',
    summary: 'Stay → Guest → Payment → Review, and what each step checks for you.',
    minutes: 7,
    kind: 'practice',
    kb: ['TWKB-1'],
    blocks: [
      { kind: 'text', body: 'Every reservation goes through the same **four steps**. Each step checks your input before you can move on, and the folio preview on the right updates as you go.' },
      {
        kind: 'steps',
        items: [
          '**Stay**: dates, adults and children, rate plan, room type (with live availability), room assignment and booking source.',
          '**Guest**: first and last name, optional pronouns, email, phone, address, VIP flag and special requests.',
          '**Payment**: card, cash, bank transfer or pay at property, plus how much to collect now.',
          '**Review**: check each block, read the cancellation policy to the guest, tick that they accepted it, then confirm.',
        ],
      },
      { kind: 'order', prompt: 'Put the booking steps in the order the PMS asks for them.', items: ['Choose dates and room type', 'Enter the guest’s details', 'Take payment and choose the deposit', 'Read the policy and confirm'] },
      { kind: 'callout', tone: 'tip', title: 'Room types that are greyed out', body: 'A room type is greyed out when it’s **sold out** for those dates or **too small** for the party. Try fewer guests, other dates, or a bigger room.' },
      { kind: 'check', q: { id: 'c-book-1', prompt: 'You can’t click Confirm. What have you most likely missed?', options: ['The VIP checkbox', 'Ticking that the guest accepted the cancellation policy', 'Special requests', 'Pronouns'], answer: 1, explain: 'The Review step won’t confirm until you’ve ticked that the guest accepted the policy and the total. VIP, requests and pronouns are optional.' } },
      { kind: 'sandbox', title: 'Practice booking', body: 'Make a 2-night Flexible booking for a made-up guest. The demo resets whenever you like, so nothing you do here is real.', view: 'calendar' },
    ],
  },
  {
    id: 'rateplans',
    title: 'Rate plans & deposits',
    summary: 'Flexible, Advance Saver, Bed & Breakfast, and what to collect at booking.',
    minutes: 5,
    kind: 'scenario',
    kb: ['TWKB-5'],
    blocks: [
      {
        kind: 'table',
        head: ['Plan', 'Price', 'Cancellation'],
        rows: [
          ['Flexible', 'Standard rate', 'Free until 48h before arrival, then the first night is charged'],
          ['Advance Saver', '10% off', 'Non-refundable, charged in full at booking'],
          ['Bed & Breakfast', 'Standard + $18 per adult per night', 'Same as Flexible'],
        ],
      },
      { kind: 'text', body: 'At booking you choose what to **collect now**: nothing (the card is a guarantee), the **first night** (rate plus both taxes), or the **full stay**. Advance Saver always collects in full.' },
      {
        kind: 'scenario',
        prompt: 'A guest is booking a weekend for a wedding. Their plans are fixed and they want “the cheapest option.” What do you recommend?',
        options: [
          { text: 'Advance Saver, after explaining that it’s non-refundable', correct: true, feedback: 'Right. Fixed plans plus price-sensitive is exactly who Advance Saver is for. Say the word “non-refundable” out loud.' },
          { text: 'Flexible, because it’s always safest', correct: false, feedback: 'Flexible is a fine default, but the guest asked for the cheapest option and their plans are fixed. Advance Saver saves them 10%.' },
          { text: 'Bed & Breakfast, because breakfast is good value', correct: false, feedback: 'B&B costs more ($18 per adult per night). Mention it, but it isn’t the cheapest.' },
        ],
      },
      { kind: 'check', q: { id: 'c-rate-1', prompt: 'A Flexible guest cancels 30 hours before arrival. What happens?', options: ['No charge', 'First night is charged', 'Full stay is charged', 'Shift lead decides'], answer: 1, explain: 'Inside 48h, Flexible (and B&B) keep the first night. Waivers are a shift-lead decision, but the policy itself is the first night.' } },
    ],
  },
  {
    id: 'pricing',
    title: 'Folio math: rates, fees & taxes',
    summary: 'Work out a folio by hand, so you can explain any bill with confidence.',
    minutes: 8,
    kind: 'practice',
    kb: ['TWKB-6'],
    blocks: [
      { kind: 'callout', tone: 'info', title: 'The formula', body: '**Total = (room nights + fees) × (1 + 6% lodging tax + 9.1% sales tax)**. Friday and Saturday nights are **+15%**. The amenity fee is **$12 per night**.' },
      {
        kind: 'table',
        head: ['Room type', 'Base / night', 'Sleeps'],
        rows: [
          ['Garden Queen', '$149', '2'],
          ['Harbor King', '$189', '2'],
          ['Sage Double Queen', '$219', '4'],
          ['Lighthouse Suite', '$349', '4'],
        ],
      },
      { kind: 'folio', prompt: 'Harbor King · Mon 15 → Thu 18 Mar 2027 · 2 adults · Flexible. What’s the folio total?', ask: 'total', stay: { roomTypeId: 'KG', checkIn: '2027-03-15', checkOut: '2027-03-18', ratePlan: 'flex', adults: 2 } },
      { kind: 'folio', prompt: 'Garden Queen · Fri 19 → Sun 21 Mar 2027 · 2 adults · Bed & Breakfast. Both nights are weekend nights. What’s the total?', ask: 'total', stay: { roomTypeId: 'QN', checkIn: '2027-03-19', checkOut: '2027-03-21', ratePlan: 'bb', adults: 2 } },
      { kind: 'folio', prompt: 'Sage Double Queen · Sat 20 → Mon 22 Mar 2027 · 3 adults · Flexible, first-night deposit. How much do you collect now?', ask: 'deposit', stay: { roomTypeId: 'DQ', checkIn: '2027-03-20', checkOut: '2027-03-22', ratePlan: 'flex', adults: 3 } },
      { kind: 'callout', tone: 'tip', title: 'When a guest asks “why is Saturday more?”', body: 'Point to the **weekend** tag on that night in the folio. A calm, specific answer ends most bill questions.' },
    ],
  },

  // ───────────────────────── Arrivals & departures
  {
    id: 'checkin',
    title: 'Checking a guest in',
    summary: 'A smooth arrival in under three minutes, and what to do when the room isn’t ready.',
    minutes: 5,
    kind: 'scenario',
    kb: ['TWKB-2', 'TWKB-8'],
    blocks: [
      {
        kind: 'steps',
        items: [
          'Open the booking from **Dashboard → Arrivals**, or search with ⌘/Ctrl + K.',
          'Greet the guest by name, using their pronouns if they’re on file (the green tag).',
          'Confirm dates, room type, number of guests and any special request.',
          'Check the room status. **Inspected** or **Clean** is ready.',
          'Collect any balance due, then click **Check in**.',
        ],
      },
      {
        kind: 'scenario',
        prompt: 'It’s 3:05 PM. The guest is at the desk, and the drawer warns: “Room 102 is not cleaned yet.” What do you do?',
        options: [
          { text: 'Check them in anyway and send them up. Housekeeping will catch up.', correct: false, feedback: 'Never send a guest to a dirty room. It’s the fastest way to a bad review.' },
          { text: 'Call housekeeping for an ETA, offer luggage storage, and take a mobile number.', correct: true, feedback: 'Yes. Be honest, get an ETA, and make the wait easy. If it’ll be more than 30 minutes, bring in the shift lead about a room move.' },
          { text: 'Move them to any empty room yourself.', correct: false, feedback: 'Room moves go through the shift lead, because they affect rates, other arrivals and housekeeping.' },
        ],
      },
      { kind: 'check', q: { id: 'c-ci-1', prompt: 'You can’t see a Check in button on a booking. Why not?', options: ['The guest is a VIP', 'The booking isn’t Confirmed, or arrival is in the future', 'The card is Amex', 'The room is Inspected'], answer: 1, explain: 'Check in only appears for Confirmed bookings on or after the arrival date.' } },
    ],
  },
  {
    id: 'checkout',
    title: 'Checking out & settling the folio',
    summary: 'Settle the balance and hand the room straight to housekeeping.',
    minutes: 4,
    kind: 'practice',
    kb: ['TWKB-3'],
    blocks: [
      { kind: 'text', body: 'Check-out is by **11:00 AM**. If the guest owes anything, the button reads **Check out & collect $X**, and one click records the payment and checks them out.' },
      { kind: 'callout', tone: 'info', title: 'What the system does for you', body: 'Checking out a guest marks the room **Dirty** automatically, so it shows up on the housekeeping board straight away.' },
      { kind: 'numeric', prompt: 'A folio totals $694.05, and the guest paid a first-night deposit of $217.54 at booking. What does the check-out button collect?', answer: 476.51, tolerance: 0.01, prefix: '$', explain: '$694.05 − $217.54 = $476.51. The Payments list in the drawer shows every deposit.' },
      { kind: 'check', q: { id: 'c-co-1', prompt: 'A guest disputes the amenity fee at check-out. What do you do first?', options: ['Remove the fee', 'Check them out and email the shift lead', 'Don’t check them out yet. Bring in the shift lead.', 'Tell them it’s non-negotiable'], answer: 2, explain: 'Disputes go to Tier 2 before you check the guest out, so the folio can still be adjusted.' } },
    ],
  },
  {
    id: 'cancel',
    title: 'Handling cancellations',
    summary: 'Apply the policy kindly and consistently, and know when a waiver is someone else’s call.',
    minutes: 4,
    kind: 'scenario',
    kb: ['TWKB-4', 'TWKB-13'],
    blocks: [
      {
        kind: 'table',
        head: ['Rate plan', '> 48h before arrival', '< 48h before arrival'],
        rows: [
          ['Flexible', 'Free', 'First night charged'],
          ['Bed & Breakfast', 'Free', 'First night charged'],
          ['Advance Saver', 'Non-refundable', 'Non-refundable'],
        ],
      },
      {
        kind: 'scenario',
        prompt: 'An Advance Saver guest cancels because of a family emergency and asks for a refund.',
        options: [
          { text: '“That rate is non-refundable, sorry.” End of call.', correct: false, feedback: 'Accurate, but cold, and it skips the waiver process that exists for exactly this.' },
          { text: '“I’m so sorry. That rate is non-refundable, but I’ll pass your request to my shift lead today and we’ll call you back.”', correct: true, feedback: 'Empathy, the policy, a clear next step and no promise you can’t keep. Log it in the four-line format.' },
          { text: 'Cancel it and promise a full refund.', correct: false, feedback: 'You can’t approve waivers, and a promise the hotel can’t keep makes things worse.' },
        ],
      },
      { kind: 'callout', tone: 'warn', title: 'OTA bookings', body: 'Booking.com, Expedia and Airbnb guests cancel **through the OTA**. Only cancel in the PMS once the OTA confirms, or the room can be double-sold.' },
    ],
  },

  // ───────────────────────── Essentials
  {
    id: 'pronouns',
    title: 'Pronouns & respectful service',
    summary: 'Ask, don’t assume. Record only what the guest shares, and use it.',
    minutes: 3,
    kind: 'scenario',
    kb: ['TWKB-10'],
    blocks: [
      { kind: 'text', body: 'Pronouns are **optional** on every booking. When they’re on file, they appear as a **green tag** next to the guest’s name, and everyone uses them. When they aren’t, use the guest’s **name**.' },
      {
        kind: 'scenario',
        prompt: 'An OTA booking for “Sam Ellery” arrives with no pronouns. What goes in the field?',
        options: [
          { text: 'Leave it blank', correct: true, feedback: 'Yes. Only record what the guest tells you. Use “Sam” until you know.' },
          { text: 'they/them, to be safe', correct: false, feedback: 'Kindly meant, but it’s still a guess. Leave it blank.' },
          { text: 'Whatever the name suggests', correct: false, feedback: 'Never infer pronouns from a name, voice or appearance.' },
        ],
      },
      { kind: 'callout', tone: 'tip', title: 'If you slip', body: 'Correct yourself briefly (“sorry, *they*…”) and carry on. A long apology puts the spotlight on the guest.' },
    ],
  },
  {
    id: 'cards',
    title: 'Card data: the one rule',
    summary: 'The PMS payment step is the only place a card number ever goes.',
    minutes: 3,
    kind: 'scenario',
    kb: ['TWKB-11'],
    blocks: [
      {
        kind: 'table',
        head: ['The PMS keeps', 'The PMS never keeps'],
        rows: [
          ['Brand, last four digits, expiry, name on card', 'Full card number, security code'],
        ],
      },
      {
        kind: 'scenario',
        prompt: 'A guest emails a photo of their card “to save time.” What do you do?',
        options: [
          { text: 'Type the number into the booking, then delete the email', correct: false, feedback: 'The number has already been exposed by email. Don’t use it. Ask for a call.' },
          { text: 'Delete it without saving, reply with the “Card sent by email” macro, and tell the shift lead', correct: true, feedback: 'Exactly. Delete it, send the macro, and log it. The guest has done nothing wrong, so keep the reply friendly.' },
          { text: 'Forward it to the shift lead to deal with', correct: false, feedback: 'Forwarding copies the card number into another inbox. Delete it, and just tell the shift lead it happened.' },
        ],
      },
      { kind: 'check', q: { id: 'c-card-1', prompt: 'Where can a guest’s security code (CVC) be written down?', options: ['Special requests', 'A sticky note, shredded after check-in', 'Nowhere. It’s only typed into the payment step.', 'The shift log'], answer: 2, explain: 'The security code is never stored, not even by the PMS.' } },
    ],
  },

  // ───────────────────────── Guest communication
  {
    id: 'macros',
    title: 'Writing to guests',
    summary: 'Use the templates, personalise the first line, and never include card numbers.',
    minutes: 4,
    kind: 'scenario',
    kb: ['TWKB-13', 'TWKB-14'],
    blocks: [
      { kind: 'text', body: 'Our templates (macros) cover confirmations, pre-arrival notes, cancellations, declined cards and thank-yous. Fill in the `{placeholders}` from the reservation drawer, then **personalise the first line**. That’s the part guests remember.' },
      {
        kind: 'scenario',
        prompt: 'Which opening line is best for a booking confirmation to a guest celebrating an anniversary?',
        options: [
          { text: '“Dear Customer, your booking has been processed.”', correct: false, feedback: 'We say “guest”, and this reads like a machine wrote it.' },
          { text: '“Hi Priya, happy early anniversary! Your Harbor King is confirmed for 14–16 Feb.”', correct: true, feedback: 'Their name, the occasion, and the key facts in one line. Lovely.' },
          { text: '“Hi Priya, see the details below.”', correct: false, feedback: 'Friendly, but it misses the one thing that makes this stay special.' },
        ],
      },
      { kind: 'callout', tone: 'info', title: 'Translated templates', body: 'The Spanish confirmation is an **AI translation waiting for native review**. Don’t send it to guests until the 🌐 note is removed from the Knowledge Hub page.' },
    ],
  },
  {
    id: 'escalation',
    title: 'Escalate the right way',
    summary: 'Know your tier, and hand off in four lines.',
    minutes: 5,
    kind: 'practice',
    kb: ['TWKB-12'],
    blocks: [
      {
        kind: 'table',
        head: ['Tier', 'Who', 'Owns'],
        rows: [
          ['1', 'Front desk agent', 'Bookings, check-in/out, payments on file, macros'],
          ['2', 'Shift lead', 'Refunds, waivers, room moves, rate overrides, disputes, suspected fraud'],
          ['3', 'General manager', 'Safety incidents, chargebacks over $500, press or legal'],
        ],
      },
      { kind: 'order', prompt: 'Put the four-line hand-off in order.', items: ['What happened', 'What I did', 'What’s needed', 'By when'] },
      {
        kind: 'scenario',
        prompt: 'A guest slips in the lobby and hurts their wrist.',
        options: [
          { text: 'Fill in a four-line hand-off for the shift lead', correct: false, feedback: 'Safety first, paperwork later.' },
          { text: 'Make sure the guest is safe, call emergency services if needed, then contact the general manager', correct: true, feedback: 'Yes. Safety incidents go straight to Tier 3, after the guest is cared for.' },
          { text: 'Offer a drink voucher', correct: false, feedback: 'Kind, but it isn’t the priority, and it can look like you’re trying to make the problem go away.' },
        ],
      },
    ],
  },

  // ───────────────────────── Housekeeping
  {
    id: 'housekeeping',
    title: 'Room statuses that keep the desk moving',
    summary: 'Dirty → Clean → Inspected, plus when to take a room out of order.',
    minutes: 4,
    kind: 'practice',
    kb: ['TWKB-8'],
    blocks: [
      {
        kind: 'table',
        head: ['Status', 'Set by', 'Can a guest check in?'],
        rows: [
          ['🟠 Dirty', 'System at check-out, or manually', 'No'],
          ['🔵 Clean', 'Room attendant', 'Yes'],
          ['🟢 Inspected', 'Supervisor', 'Yes, the best option'],
          ['🔴 Out of order', 'Shift lead or maintenance', 'No, and it can’t be sold'],
        ],
      },
      { kind: 'order', prompt: 'Put a normal room turn in order.', items: ['Guest checks out: room goes Dirty', 'Attendant cleans and taps Clean', 'Supervisor walks through and taps Inspected', 'Next guest checks in'] },
      {
        kind: 'scenario',
        prompt: 'You find a leaking pipe under the sink in 207. A guest arrives there in 2 hours.',
        options: [
          { text: 'Finish cleaning, mark Clean, and mention it later', correct: false, feedback: 'The next guest walks into a leak, and the desk had no warning.' },
          { text: 'Tap OOO on the room card and tell the shift lead now', correct: true, feedback: 'Right. OOO takes the room off sale straight away, and the shift lead can move the arrival.' },
        ],
      },
      { kind: 'sandbox', title: 'Try it in the PMS', body: 'Open Rooms, find a dirty room and mark it Clean. Then look at the Dashboard’s housekeeping card update.', view: 'rooms' },
    ],
  },

  // ───────────────────────── Shift leadership
  {
    id: 'metrics',
    title: 'Occupancy, ADR & RevPAR',
    summary: 'The three numbers on every hotel dashboard, and how they fit together.',
    minutes: 6,
    kind: 'practice',
    kb: ['TWKB-9', 'TWKB-14'],
    blocks: [
      {
        kind: 'table',
        head: ['Metric', 'Formula'],
        rows: [
          ['Occupancy', 'Rooms occupied ÷ sellable rooms'],
          ['ADR', 'Room revenue ÷ rooms occupied'],
          ['RevPAR', 'Room revenue ÷ sellable rooms (= Occupancy × ADR)'],
        ],
      },
      { kind: 'callout', tone: 'info', title: 'Sellable rooms', body: 'Sellable rooms = 23 minus any rooms that are out of order. Fees and taxes are never included in room revenue.' },
      { kind: 'numeric', prompt: 'Tonight 18 of 22 sellable rooms are occupied, and room revenue is $4,140. What’s the ADR?', answer: 230, tolerance: 0.01, prefix: '$', explain: '$4,140 ÷ 18 rooms occupied = $230.00.' },
      { kind: 'numeric', prompt: 'Same night. What’s the RevPAR?', answer: 188.18, tolerance: 0.01, prefix: '$', explain: '$4,140 ÷ 22 sellable rooms = $188.18. Check it: 81.8% occupancy × $230 ADR ≈ $188.18.' },
      { kind: 'check', q: { id: 'c-met-1', prompt: 'A room goes out of order and nothing else changes. What happens to occupancy?', options: ['It goes down', 'It goes up', 'It stays the same', 'It can’t be calculated'], answer: 1, explain: 'Sellable rooms drop, the bottom of the fraction gets smaller, and occupancy rises.' } },
    ],
  },
  {
    id: 'releases',
    title: 'Keeping the team current after a release',
    summary: 'How a product release turns into updated docs, lessons and a huddle.',
    minutes: 4,
    kind: 'read',
    kb: ['TWKB-15', 'TWKB-16'],
    blocks: [
      { kind: 'text', body: 'Every Knowledge Hub article names the **release ticket** it’s based on. When a ticket ships, the articles that cite it are marked **Needs update**, and so are the Academy lessons built from them.' },
      {
        kind: 'steps',
        items: [
          'Product links the release ticket (PMS-###) to the knowledge base.',
          'Articles citing that ticket are marked **Needs update** automatically.',
          'AI drafts the changes from the ticket and its release notes.',
          'A subject-matter expert checks them against the build and marks them **Verified**.',
          'Academy lessons built from those articles are refreshed, and shift leads run a 10-minute huddle.',
        ],
      },
      { kind: 'callout', tone: 'warn', title: 'Human sign-off is required', body: 'AI can draft and flag. Only a named person can mark content **Verified**. Policy, money, safety and legal content is always written and owned by a person.' },
      { kind: 'check', q: { id: 'c-rel-1', prompt: 'An AI-drafted update looks right to you. Can you publish it as Verified?', options: ['Yes, if it reads well', 'Only after you’ve followed the steps in the current build and re-checked any numbers', 'Yes, AI drafts are pre-verified', 'Only the AI can verify it'], answer: 1, explain: 'Verification means checking against the live product, not just reading it.' } },
    ],
  },
]

export const LESSON_BY_ID = Object.fromEntries(LESSONS.map((l) => [l.id, l])) as Record<string, Lesson>

export const QUESTIONS: Question[] = [
  { id: 'q-start-1', lessonId: 'tour', prompt: 'Which key starts a new reservation from anywhere in the PMS?', options: ['R', 'N', 'B', 'Enter'], answer: 1, explain: 'N opens a new reservation, as long as you aren’t typing in a field.' },
  { id: 'q-start-2', lessonId: 'calendar', prompt: 'On the Calendar, a green bar means…', options: ['Confirmed', 'In house', 'Checked out', 'VIP'], answer: 1, explain: 'Green = in house, blue = confirmed, grey = checked out.' },
  { id: 'q-start-3', lessonId: 'calendar', prompt: 'You drag across three empty nights in Room 108. What happens?', options: ['The nights are blocked', 'The booking flow opens with 108 and those dates filled in', 'Housekeeping is notified', 'Nothing. You need to press N first.'], answer: 1, explain: 'Drag-to-book fills in the room and dates for you.' },

  { id: 'q-res-1', lessonId: 'booking', prompt: 'Which guest field is optional?', options: ['Email', 'Phone', 'Pronouns', 'Last name'], answer: 2, explain: 'Pronouns are optional and only recorded when the guest shares them.' },
  { id: 'q-res-2', lessonId: 'rateplans', prompt: 'Which rate plan always charges the full stay at booking?', options: ['Flexible', 'Bed & Breakfast', 'Advance Saver', 'None of them'], answer: 2, explain: 'Advance Saver is 10% off and non-refundable, charged in full.' },
  { id: 'q-res-3', lessonId: 'pricing', prompt: 'Which nights get the +15% weekend uplift?', options: ['Saturday and Sunday', 'Friday and Saturday', 'Friday, Saturday and Sunday', 'Every night in summer'], answer: 1, explain: 'Friday and Saturday nights. A Sunday night is a standard rate.' },
  { id: 'q-res-4', lessonId: 'pricing', prompt: 'What are the two taxes, and what do they apply to?', options: ['6% and 9.1%, on room nights only', '6% and 9.1%, on room nights plus fees', '15.1%, on the room only', '9.1%, on fees only'], answer: 1, explain: 'Lodging tax (6%) and sales tax (9.1%) both apply to room nights plus fees.' },
  { id: 'q-res-5', lessonId: 'pricing', prompt: 'What does the $12 per night amenity fee cover?', options: ['Breakfast', 'Wi-Fi, bikes and parking', 'Late check-out', 'Housekeeping'], answer: 1, explain: 'Wi-Fi, bikes and parking. Breakfast is part of the B&B plan.' },

  { id: 'q-ad-1', lessonId: 'checkin', prompt: 'The room shows Dirty and the guest is at the desk. What’s the right first move?', options: ['Check them in anyway', 'Call housekeeping for an ETA and offer luggage storage', 'Mark the room Clean yourself', 'Cancel the booking'], answer: 1, explain: 'Never send a guest to a room that isn’t ready. Get an ETA and look after the guest while they wait.' },
  { id: 'q-ad-2', lessonId: 'checkout', prompt: 'What happens to a room when its guest checks out?', options: ['Nothing', 'It becomes Dirty automatically', 'It becomes Inspected', 'It goes out of order'], answer: 1, explain: 'Check-out marks the room Dirty so housekeeping sees it straight away.' },
  { id: 'q-ad-3', lessonId: 'cancel', prompt: 'A Booking.com guest asks you to cancel. What do you do?', options: ['Cancel in the PMS straight away', 'Ask them to cancel through Booking.com, then cancel in the PMS once it’s confirmed', 'Refuse', 'Change the rate plan'], answer: 1, explain: 'OTA bookings are cancelled through the OTA first, so the room isn’t double-sold.' },
  { id: 'q-ad-4', lessonId: 'cancel', prompt: 'Who can approve a cancellation fee waiver?', options: ['Any agent', 'The shift lead', 'The guest', 'Housekeeping'], answer: 1, explain: 'Waivers are Tier 2: the shift lead.' },

  { id: 'q-ess-1', lessonId: 'pronouns', prompt: 'A guest’s pronouns aren’t on file. How do you refer to them?', options: ['Guess from their name', 'Use their name', 'Always use he/him', 'Ask other staff'], answer: 1, explain: 'Use their name until they share their pronouns.' },
  { id: 'q-ess-2', lessonId: 'cards', prompt: 'What does the PMS store about a card?', options: ['Full number and security code', 'Brand, last four digits, expiry and name on card', 'Only the security code', 'A photo of the card'], answer: 1, explain: 'Never the full number or the security code.' },
  { id: 'q-ess-3', lessonId: 'cards', prompt: 'A guest messages their full card number. What do you do?', options: ['Use it, then delete the message', 'Delete it, send the “Card sent by email” macro, and tell the shift lead', 'Save it in special requests', 'Forward it to a colleague'], answer: 1, explain: 'Don’t use or copy it. Delete it, send the macro and log it.' },

  { id: 'q-gc-1', lessonId: 'macros', prompt: 'Which part of a template should you always personalise?', options: ['The sign-off', 'The first line', 'The subject line only', 'Nothing. Templates are final.'], answer: 1, explain: 'The first line is what guests notice.' },
  { id: 'q-gc-2', lessonId: 'escalation', prompt: 'What are the four lines of a hand-off?', options: ['Who, what, where, why', 'What happened, What I did, What’s needed, By when', 'Problem, cause, fix, owner', 'Guest, room, code, amount'], answer: 1, explain: 'What happened / What I did / What’s needed / By when.' },
  { id: 'q-gc-3', lessonId: 'escalation', prompt: 'A chargeback over $500 arrives. Who owns it?', options: ['Front desk agent', 'Shift lead', 'General manager', 'Housekeeping'], answer: 2, explain: 'Chargebacks over $500 are Tier 3.' },

  { id: 'q-hk-1', lessonId: 'housekeeping', prompt: 'Which statuses mean a guest can check in?', options: ['Dirty or Clean', 'Clean or Inspected', 'Only Inspected', 'Out of order'], answer: 1, explain: 'Clean and Inspected are both ready. Inspected is the best option.' },
  { id: 'q-hk-2', lessonId: 'housekeeping', prompt: 'When should a room be marked Out of order?', options: ['When it’s dirty', 'When it’s broken or unsafe', 'When it’s vacant', 'At the end of each shift'], answer: 1, explain: 'OOO is for maintenance problems. It takes the room off sale.' },

  { id: 'q-sl-1', lessonId: 'metrics', prompt: 'RevPAR equals…', options: ['ADR × rooms occupied', 'Occupancy × ADR', 'Revenue ÷ guests', 'ADR − taxes'], answer: 1, explain: 'RevPAR = Occupancy × ADR = room revenue ÷ sellable rooms.' },
  { id: 'q-sl-2', lessonId: 'metrics', prompt: 'Which goes into room revenue for ADR?', options: ['Room nights only', 'Room nights plus fees', 'Everything including taxes', 'Deposits only'], answer: 0, explain: 'Room nights only. Fees and taxes are left out.' },
  { id: 'q-sl-3', lessonId: 'releases', prompt: 'A release changes how check-out works. What happens to the “Check out” article?', options: ['Nothing until someone notices', 'It’s marked Needs update automatically, then re-verified by a person', 'AI rewrites and publishes it', 'It’s deleted'], answer: 1, explain: 'The Source ticket mapping flags it. A person re-verifies it.' },
]

export const QUESTION_BY_ID = Object.fromEntries(QUESTIONS.map((q) => [q.id, q])) as Record<string, Question>

export const BADGES: Badge[] = [
  { id: 'b-start', name: 'First Shift', blurb: 'Found your way around Tidewater', icon: '🧭', tone: 'mist' },
  { id: 'b-res', name: 'Booking Pro', blurb: 'Reservations, rate plans and folio math', icon: '🛎️', tone: 'sage' },
  { id: 'b-ad', name: 'Smooth Arrivals', blurb: 'Check-in, check-out and cancellations', icon: '🔑', tone: 'mist' },
  { id: 'b-ess', name: 'Trusted Hands', blurb: 'Respectful service and card security', icon: '🛡️', tone: 'sand' },
  { id: 'b-gc', name: 'Guest Whisperer', blurb: 'Guest communication and escalation', icon: '💬', tone: 'sage' },
  { id: 'b-hk', name: 'Housekeeping Hero', blurb: 'Room statuses and maintenance calls', icon: '🧹', tone: 'sand' },
  { id: 'b-sl', name: 'Shift Captain', blurb: 'Metrics, escalation and release readiness', icon: '⚓', tone: 'mist' },
  { id: 'b-fda', name: 'Certified Front Desk Agent', blurb: 'Passed the Front Desk certification', icon: '🏅', tone: 'sage' },
  { id: 'b-hkpath', name: 'Housekeeping Path Complete', blurb: 'Finished every Housekeeping module', icon: '✨', tone: 'sage' },
  { id: 'b-slpath', name: 'Shift Lead Path Complete', blurb: 'Finished every Shift Lead module', icon: '🧑‍✈️', tone: 'sage' },
]

export const BADGE_BY_ID = Object.fromEntries(BADGES.map((b) => [b.id, b])) as Record<string, Badge>

export const MODULES: Module[] = [
  { id: 'm-start', title: 'Getting started', summary: 'Find your way around the PMS and read the tape chart.', lessons: ['tour', 'calendar'], quiz: ['q-start-1', 'q-start-2', 'q-start-3'], badge: 'b-start' },
  { id: 'm-res', title: 'Reservations', summary: 'Book a stay, pick the right rate, and explain any folio.', lessons: ['booking', 'rateplans', 'pricing'], quiz: ['q-res-1', 'q-res-2', 'q-res-3', 'q-res-4', 'q-res-5'], badge: 'b-res' },
  { id: 'm-ad', title: 'Arrivals & departures', summary: 'Check-in, check-out and cancellations, done well.', lessons: ['checkin', 'checkout', 'cancel'], quiz: ['q-ad-1', 'q-ad-2', 'q-ad-3', 'q-ad-4'], badge: 'b-ad' },
  { id: 'm-ess', title: 'Service & security essentials', summary: 'For all staff: respectful service and keeping card data safe.', lessons: ['pronouns', 'cards'], quiz: ['q-ess-1', 'q-ess-2', 'q-ess-3'], badge: 'b-ess' },
  { id: 'm-gc', title: 'Guest communication', summary: 'Write well, and escalate the right way.', lessons: ['macros', 'escalation'], quiz: ['q-gc-1', 'q-gc-2', 'q-gc-3'], badge: 'b-gc' },
  { id: 'm-hk', title: 'Housekeeping workflow', summary: 'Room statuses that keep the front desk moving.', lessons: ['housekeeping'], quiz: ['q-hk-1', 'q-hk-2'], badge: 'b-hk' },
  { id: 'm-sl', title: 'Running the shift', summary: 'Metrics, hand-offs and release readiness.', lessons: ['metrics', 'escalation', 'releases'], quiz: ['q-sl-1', 'q-sl-2', 'q-sl-3', 'q-gc-3'], badge: 'b-sl' },
]

export const MODULE_BY_ID = Object.fromEntries(MODULES.map((m) => [m.id, m])) as Record<string, Module>

export const PATHS: Path[] = [
  {
    id: 'fda',
    role: 'Front desk agent',
    title: 'Front Desk Agent',
    description: 'Everything you need for a solo shift at the desk, from your first booking to a tricky cancellation.',
    hours: 2,
    modules: ['m-start', 'm-res', 'm-ad', 'm-ess', 'm-gc'],
    badge: 'b-fda',
    certification: {
      title: 'Tidewater Certified Front Desk Agent',
      passMark: 0.8,
      questions: ['q-start-2', 'q-res-2', 'q-res-3', 'q-res-4', 'q-ad-1', 'q-ad-2', 'q-ad-3', 'q-ess-2', 'q-ess-3', 'q-gc-2'],
    },
  },
  {
    id: 'hk',
    role: 'Housekeeping',
    title: 'Housekeeping',
    description: 'Room statuses, maintenance calls, and the service basics every team member shares.',
    hours: 0.5,
    modules: ['m-ess', 'm-hk'],
    badge: 'b-hkpath',
  },
  {
    id: 'sl',
    role: 'Shift lead',
    title: 'Shift Lead',
    description: 'Run the shift: read the numbers, own escalations, and keep the team current after every release.',
    hours: 1.25,
    modules: ['m-ess', 'm-ad', 'm-sl'],
    badge: 'b-slpath',
  },
]

export const PATH_BY_ID = Object.fromEntries(PATHS.map((p) => [p.id, p])) as Record<string, Path>
