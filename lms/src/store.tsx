import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { toISO } from '@pms/lib/format'
import { BADGE_BY_ID, MODULE_BY_ID, PATH_BY_ID } from './data/curriculum'

const KEY = 'front-desk-academy:v1'
export const MODULE_PASS = 0.66

export interface QuizResult {
  best: number
  attempts: number
  passedAt?: string
}

export interface Review {
  status: 'approved' | 'changes'
  note: string
  at: string
}

export interface Progress {
  name: string
  pathId: string
  startedAt: string
  lessonsDone: Record<string, string>
  /** interactive blocks the learner has attempted, keyed lessonId:blockIndex */
  practice: Record<string, boolean>
  quizzes: Record<string, QuizResult> // moduleId, or 'cert:<pathId>'
  answers: Record<string, { attempts: number; correct: number }>
  badges: Record<string, string>
  certificates: Record<string, { code: string; date: string; score: number }>
  reviews: Record<string, Review>
  flagged: Record<string, string> // question id → date flagged for content review
}

const fresh = (): Progress => ({
  name: '',
  pathId: 'fda',
  startedAt: toISO(new Date()),
  lessonsDone: {},
  practice: {},
  quizzes: {},
  answers: {},
  badges: {},
  certificates: {},
  reviews: {},
  flagged: {},
})

function load(): Progress {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) return { ...fresh(), ...(JSON.parse(raw) as Progress) }
  } catch {
    /* ignore */
  }
  return fresh()
}

interface Store {
  p: Progress
  set: (fn: (p: Progress) => Progress) => void
  completeLesson: (id: string) => void
  markPractice: (key: string) => void
  /** records a quiz attempt and returns any badge ids newly earned */
  recordQuiz: (key: string, score: number, answers: { id: string; correct: boolean }[]) => string[]
  reset: () => void
}

const Ctx = createContext<Store | null>(null)

const certCode = () => `TW-FDA-${Math.random().toString(36).slice(2, 7).toUpperCase()}`

export function AcademyProvider({ children }: { children: ReactNode }) {
  const [p, setP] = useState<Progress>(load)
  useEffect(() => localStorage.setItem(KEY, JSON.stringify(p)), [p])

  const value = useMemo<Store>(() => {
    const today = toISO(new Date())
    return {
      p,
      set: (fn) => setP(fn),
      completeLesson: (id) => setP((s) => (s.lessonsDone[id] ? s : { ...s, lessonsDone: { ...s.lessonsDone, [id]: today } })),
      markPractice: (key) => setP((s) => (s.practice[key] ? s : { ...s, practice: { ...s.practice, [key]: true } })),
      recordQuiz: (key, score, answers) => {
        // Compute against the current state so the caller gets the earned badges back synchronously.
        const s = p
        const prev = s.quizzes[key]
        const isCert = key.startsWith('cert:')
        const pathId = key.slice(5)
        const pass = isCert ? PATH_BY_ID[pathId].certification!.passMark : MODULE_PASS
        const passed = score >= pass
        const quizzes = { ...s.quizzes, [key]: { best: Math.max(prev?.best ?? 0, score), attempts: (prev?.attempts ?? 0) + 1, passedAt: prev?.passedAt ?? (passed ? today : undefined) } }
        const ans = { ...s.answers }
        for (const a of answers) {
          const cur = ans[a.id] ?? { attempts: 0, correct: 0 }
          ans[a.id] = { attempts: cur.attempts + 1, correct: cur.correct + (a.correct ? 1 : 0) }
        }
        const badges = { ...s.badges }
        const certificates = { ...s.certificates }
        const earned: string[] = []
        const award = (id: string) => {
          if (!badges[id] && BADGE_BY_ID[id]) {
            badges[id] = today
            earned.push(id)
          }
        }
        if (passed && !isCert) {
          award(MODULE_BY_ID[key].badge)
          // Non-certified paths complete when every module quiz is passed.
          for (const path of Object.values(PATH_BY_ID)) {
            if (!path.certification && path.modules.every((m) => quizzes[m]?.passedAt)) award(path.badge)
          }
        }
        if (passed && isCert) {
          award(PATH_BY_ID[pathId].badge)
          if (!certificates[pathId]) certificates[pathId] = { code: certCode(), date: today, score }
        }
        setP({ ...s, quizzes, answers: ans, badges, certificates })
        return earned
      },
      reset: () => setP(fresh()),
    }
  }, [p])

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAcademy() {
  const s = useContext(Ctx)
  if (!s) throw new Error('useAcademy must be used inside AcademyProvider')
  return s
}
