import type { RatePlanId, RoomTypeId } from '@pms/types'

export type Verification = 'AI draft' | 'In review' | 'Verified' | 'Needs update'

/** A Notion knowledge-base article that lessons are built from. */
export interface KbArticle {
  id: string // TWKB-1
  title: string
  url: string
  verification: Verification
}

export interface Question {
  id: string
  prompt: string
  options: string[]
  answer: number
  explain: string
  /** lesson to revisit when this is missed */
  lessonId: string
}

export type Block =
  | { kind: 'text'; body: string }
  | { kind: 'callout'; tone: 'tip' | 'warn' | 'info'; title: string; body: string }
  | { kind: 'steps'; items: string[] }
  | { kind: 'table'; head: string[]; rows: string[][] }
  | { kind: 'check'; q: Omit<Question, 'lessonId'> }
  | { kind: 'order'; prompt: string; items: string[] }
  | { kind: 'scenario'; prompt: string; options: { text: string; correct: boolean; feedback: string }[] }
  | {
      kind: 'folio'
      prompt: string
      ask: 'total' | 'deposit'
      stay: { roomTypeId: RoomTypeId; checkIn: string; checkOut: string; ratePlan: RatePlanId; adults: number }
    }
  | { kind: 'numeric'; prompt: string; answer: number; tolerance: number; prefix?: string; suffix?: string; explain: string }
  | { kind: 'sandbox'; title: string; body: string; view: string }

export type LessonKind = 'read' | 'practice' | 'scenario'

export interface Lesson {
  id: string
  title: string
  summary: string
  minutes: number
  kind: LessonKind
  kb: string[] // KbArticle ids
  blocks: Block[]
}

export interface Module {
  id: string
  title: string
  summary: string
  lessons: string[]
  quiz: string[] // Question ids
  badge: string // earned by passing the module quiz
}

export interface Badge {
  id: string
  name: string
  blurb: string
  icon: string // emoji
  tone: 'sage' | 'mist' | 'sand'
}

export interface Path {
  id: string
  role: string
  title: string
  description: string
  hours: number
  modules: string[]
  badge: string // awarded when every module quiz is passed
  certification?: { title: string; questions: string[]; passMark: number }
}
