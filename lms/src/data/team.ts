import { addDays } from 'date-fns'
import { toISO } from '@pms/lib/format'

/*
 * Demo data for the trainer view: a cohort across five fictional properties in
 * the Tidewater group, chosen to show time-zone coverage and localization needs.
 */

export interface Property {
  id: string
  name: string
  city: string
  tz: string
  lang: 'EN' | 'ES' | 'PT-BR' | 'TH'
}

export const PROPERTIES: Property[] = [
  { id: 'sh', name: 'Sage Harbor Inn', city: 'Port Townsend, US', tz: 'America/Los_Angeles', lang: 'EN' },
  { id: 'ola', name: 'Hotel Ola', city: 'Oaxaca, MX', tz: 'America/Mexico_City', lang: 'ES' },
  { id: 'brisa', name: 'Pousada Brisa', city: 'Florianópolis, BR', tz: 'America/Sao_Paulo', lang: 'PT-BR' },
  { id: 'marea', name: 'Casa Marea', city: 'Cádiz, ES', tz: 'Europe/Madrid', lang: 'ES' },
  { id: 'talay', name: 'Baan Talay', city: 'Krabi, TH', tz: 'Asia/Bangkok', lang: 'TH' },
]
export const PROPERTY_BY_ID = Object.fromEntries(PROPERTIES.map((p) => [p.id, p])) as Record<string, Property>

export interface Learner {
  id: string
  name: string
  pronouns: string
  property: string
  pathId: string
  progress: number // 0–1
  avgScore: number // 0–1
  startedDaysAgo: number
  lastActiveDaysAgo: number
  certifiedAfterDays?: number
}

const L = (id: string, name: string, pronouns: string, property: string, pathId: string, progress: number, avgScore: number, startedDaysAgo: number, lastActiveDaysAgo: number, certifiedAfterDays?: number): Learner => ({ id, name, pronouns, property, pathId, progress, avgScore, startedDaysAgo, lastActiveDaysAgo, certifiedAfterDays })

export const TEAM: Learner[] = [
  L('u1', 'Amara Okafor', 'she/her', 'sh', 'fda', 1, 0.92, 21, 1, 9),
  L('u2', 'Riley Chen', 'they/them', 'sh', 'sl', 0.72, 0.88, 14, 0),
  L('u3', 'Mateo Fernández', 'he/him', 'ola', 'fda', 1, 0.86, 30, 3, 12),
  L('u4', 'Lucía Moreno', 'she/her', 'ola', 'hk', 1, 0.95, 10, 2),
  L('u5', 'Beatriz Costa', 'she/her', 'brisa', 'fda', 0.45, 0.74, 8, 1),
  L('u6', 'Rafael Souza', 'he/him', 'brisa', 'fda', 0.2, 0.61, 6, 5),
  L('u7', 'Saoirse Byrne', 'she/her', 'marea', 'sl', 1, 0.9, 25, 4),
  L('u8', 'Diego Ramírez', 'he/him', 'marea', 'fda', 0.88, 0.79, 12, 0),
  L('u9', 'Somchai Prasert', 'he/him', 'talay', 'fda', 1, 0.83, 28, 6, 15),
  L('u10', 'Mei Tanaka', 'she/her', 'talay', 'hk', 0.5, 0.7, 4, 1),
  L('u11', 'Kai Nakamura', 'he/they', 'talay', 'fda', 0.1, 0.0, 2, 2),
  L('u12', 'Noor Haddad', 'she/they', 'sh', 'fda', 1, 0.97, 16, 0, 7),
]

/** Cohort answer history per question: [attempts, correct]. Merged with the demo learner's own answers. */
export const QUESTION_STATS: Record<string, [number, number]> = {
  'q-start-1': [42, 40], 'q-start-2': [44, 41], 'q-start-3': [40, 33],
  'q-res-1': [38, 36], 'q-res-2': [39, 33], 'q-res-3': [40, 25], 'q-res-4': [37, 20], 'q-res-5': [36, 31],
  'q-ad-1': [33, 30], 'q-ad-2': [33, 29], 'q-ad-3': [31, 17], 'q-ad-4': [31, 27],
  'q-ess-1': [52, 49], 'q-ess-2': [51, 45], 'q-ess-3': [50, 38],
  'q-gc-1': [29, 27], 'q-gc-2': [29, 24], 'q-gc-3': [34, 22],
  'q-hk-1': [18, 17], 'q-hk-2': [18, 16],
  'q-sl-1': [11, 8], 'q-sl-2': [11, 6], 'q-sl-3': [11, 10],
}

/** Live problem-solving clinics. Times are UTC hours relative to today. */
export interface Clinic {
  id: string
  title: string
  host: string
  startUTC: string
  minutes: number
  lang: string
  seats: number
  booked: number
}

function at(daysFromNow: number, utcHour: number) {
  const d = addDays(new Date(), daysFromNow)
  return `${toISO(d)}T${String(utcHour).padStart(2, '0')}:00:00Z`
}

export const CLINICS: Clinic[] = [
  { id: 'c1', title: 'Folio clinic: bring your trickiest bill', host: 'Riley Chen', startUTC: at(1, 17), minutes: 45, lang: 'EN', seats: 12, booked: 9 },
  { id: 'c2', title: 'Cancelaciones y excepciones', host: 'Saoirse Byrne', startUTC: at(2, 15), minutes: 45, lang: 'ES', seats: 12, booked: 6 },
  { id: 'c3', title: 'Shift-lead escalation lab', host: 'Riley Chen', startUTC: at(3, 1), minutes: 60, lang: 'EN', seats: 8, booked: 3 },
  { id: 'c4', title: 'Clínica de check-in e housekeeping', host: 'Beatriz Costa', startUTC: at(4, 12), minutes: 45, lang: 'PT-BR', seats: 10, booked: 4 },
]

/*
 * AI review queue. In this demo the drafts are pre-written; in production they would be
 * generated from release tickets and quiz analytics. Nothing is published without the
 * reviewer completing the verification checklist.
 */
export interface Draft {
  id: string
  kind: 'Lesson update' | 'New question' | 'Translation' | 'Content-gap fix'
  trigger: string
  target: string
  lessonId?: string
  confidence: number
  before?: string
  after: string
  checks: string[]
}

export const DRAFTS: Draft[] = [
  {
    id: 'd1',
    kind: 'Lesson update',
    trigger: 'PMS-111 · Edit stay dates after booking (v1.1, planned)',
    target: 'Making a reservation, step by step',
    lessonId: 'booking',
    confidence: 0.82,
    before: 'Changes after booking aren’t in v1.0. Escalate to the shift lead.',
    after: 'To change dates after booking, open the reservation and click **Edit stay**. The folio recalculates and any difference is added to the balance. Dates can’t be changed after check-in.',
    checks: ['Followed the steps in the v1.1 build', 'Re-checked folio recalculation numbers', 'Terms match the Glossary', 'KB article TWKB-1 updated to match'],
  },
  {
    id: 'd2',
    kind: 'Content-gap fix',
    trigger: 'q-res-4 answered correctly by only 54% of the cohort',
    target: 'Folio math: rates, fees & taxes',
    lessonId: 'pricing',
    confidence: 0.74,
    after: 'Add a callout: “Taxes apply to the room **and** the fees. Learners often tax the room nights only. Worked example: $603 subtotal × 15.1% = $91.05 in tax.”',
    checks: ['Numbers re-calculated', 'Matches TWKB-6 wording', 'Doesn’t contradict the Rate plans lesson'],
  },
  {
    id: 'd3',
    kind: 'Translation',
    trigger: 'Localization queue · ES priority market',
    target: 'Card data: the one rule (ES)',
    lessonId: 'cards',
    confidence: 0.9,
    before: 'The PMS payment step is the only place a card number ever goes.',
    after: 'El paso de pago del PMS es el único lugar donde se introduce un número de tarjeta.',
    checks: ['Reviewed by a native Spanish speaker', 'Glossary terms use the approved translations', 'Policy text sent for professional review'],
  },
  {
    id: 'd4',
    kind: 'New question',
    trigger: 'PMS-111 · Edit stay dates after booking (v1.1, planned)',
    target: 'Reservations module quiz',
    confidence: 0.68,
    after: 'Q: A guest wants to arrive a day later. They’ve booked but haven’t arrived. What do you do?\n✓ Open the reservation, click Edit stay, and confirm the new total with the guest\n✗ Cancel and rebook\n✗ Escalate to the shift lead',
    checks: ['Correct answer matches the v1.1 build', 'Distractors are plausible but clearly wrong', 'Linked to the lesson it tests'],
  },
]
