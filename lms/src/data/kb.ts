import type { KbArticle } from '../types'

/**
 * Mirror of the Notion "Knowledge Base" database (Tidewater PMS · Knowledge Hub).
 * Lessons cite these by ID so a change to an article tells us which lessons to review.
 * Verification status was synced from Notion on 2026-12-11.
 */
export const KB: KbArticle[] = [
  { id: 'TWKB-1', title: 'Create a new reservation', url: 'https://app.notion.com/p/4333b21f01bb81ec8005d57e28306bee', verification: 'In review' },
  { id: 'TWKB-2', title: 'Check in a guest', url: 'https://app.notion.com/p/4333b21f01bb8126bff7fa723bc8d0db', verification: 'In review' },
  { id: 'TWKB-3', title: 'Check out & settle the folio', url: 'https://app.notion.com/p/4333b21f01bb812dad86d3667e8d555e', verification: 'In review' },
  { id: 'TWKB-4', title: 'Cancel a reservation', url: 'https://app.notion.com/p/4333b21f01bb81eca997fd5d7cdaa6ee', verification: 'In review' },
  { id: 'TWKB-5', title: 'Rate plans, deposits & cancellation', url: 'https://app.notion.com/p/4333b21f01bb81469c35cbbf35772208', verification: 'In review' },
  { id: 'TWKB-6', title: 'Pricing, taxes & fees', url: 'https://app.notion.com/p/4333b21f01bb8169b000c977cdbe5b9b', verification: 'In review' },
  { id: 'TWKB-7', title: 'Read the calendar (tape chart)', url: 'https://app.notion.com/p/4333b21f01bb817f83eadb906dff0e1a', verification: 'In review' },
  { id: 'TWKB-8', title: 'Housekeeping status workflow', url: 'https://app.notion.com/p/4333b21f01bb81e992bbd049d9472a36', verification: 'In review' },
  { id: 'TWKB-9', title: 'Dashboard metrics (Occupancy, ADR, RevPAR)', url: 'https://app.notion.com/p/4333b21f01bb81cebc74d77c8eca7c31', verification: 'In review' },
  { id: 'TWKB-10', title: 'Guest pronouns & respectful service', url: 'https://app.notion.com/p/4333b21f01bb81f4b6eefe7024064216', verification: 'In review' },
  { id: 'TWKB-11', title: 'Card data handling', url: 'https://app.notion.com/p/4333b21f01bb811bb857cd7afb5c3c98', verification: 'In review' },
  { id: 'TWKB-12', title: 'Escalation paths & hand-offs', url: 'https://app.notion.com/p/4333b21f01bb81ed883cd581c8a1c73d', verification: 'In review' },
  { id: 'TWKB-13', title: 'Guest-facing macros', url: 'https://app.notion.com/p/4333b21f01bb81f4ae9fcda76298fdb0', verification: 'In review' },
  { id: 'TWKB-14', title: 'Glossary', url: 'https://app.notion.com/p/4333b21f01bb81aa8665c4e6a5a5be81', verification: 'In review' },
  { id: 'TWKB-15', title: 'Release notes · PMS v1.0', url: 'https://app.notion.com/p/4333b21f01bb81d7aa34eb1b4de91afd', verification: 'In review' },
  { id: 'TWKB-16', title: 'Content standards & AI verification', url: 'https://app.notion.com/p/4333b21f01bb817686eec9149b633cc9', verification: 'In review' },
]

export const KB_BY_ID = Object.fromEntries(KB.map((a) => [a.id, a])) as Record<string, KbArticle>
