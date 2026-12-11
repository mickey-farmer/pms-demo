import { LESSON_BY_ID, MODULE_BY_ID } from '../data/curriculum'
import type { Progress } from '../store'
import type { Path } from '../types'

/** Unique lessons in a path (lessons shared by two modules count once). */
export function pathLessons(path: Path) {
  return [...new Set(path.modules.flatMap((m) => MODULE_BY_ID[m].lessons))]
}

export function pathStats(p: Progress, path: Path) {
  const lessons = pathLessons(path)
  const done = lessons.filter((l) => p.lessonsDone[l]).length
  const modulesPassed = path.modules.filter((m) => p.quizzes[m]?.passedAt).length
  const minutesLeft = lessons.filter((l) => !p.lessonsDone[l]).reduce((s, l) => s + LESSON_BY_ID[l].minutes, 0)
  // Lessons and quizzes both count towards progress.
  const units = lessons.length + path.modules.length + (path.certification ? 1 : 0)
  const unitsDone = done + modulesPassed + (path.certification && p.certificates[path.id] ? 1 : 0)
  return {
    lessons,
    done,
    modulesPassed,
    minutesLeft,
    pct: unitsDone / units,
    certReady: path.modules.every((m) => p.quizzes[m]?.passedAt),
    certified: !!p.certificates[path.id],
  }
}

export type NextStep =
  | { type: 'lesson'; id: string; moduleId: string }
  | { type: 'quiz'; moduleId: string }
  | { type: 'cert' }
  | { type: 'done' }

export function nextStep(p: Progress, path: Path): NextStep {
  for (const m of path.modules) {
    const mod = MODULE_BY_ID[m]
    const lesson = mod.lessons.find((l) => !p.lessonsDone[l])
    if (lesson) return { type: 'lesson', id: lesson, moduleId: m }
    if (!p.quizzes[m]?.passedAt) return { type: 'quiz', moduleId: m }
  }
  if (path.certification && !p.certificates[path.id]) return { type: 'cert' }
  return { type: 'done' }
}

export function moduleState(p: Progress, moduleId: string) {
  const mod = MODULE_BY_ID[moduleId]
  const done = mod.lessons.filter((l) => p.lessonsDone[l]).length
  return { done, total: mod.lessons.length, passed: !!p.quizzes[moduleId]?.passedAt, best: p.quizzes[moduleId]?.best }
}

/** Where the PMS lives: the dev server port locally, a sibling folder when deployed. */
export function pmsUrl(view = 'dashboard') {
  const fromEnv = import.meta.env.VITE_PMS_URL as string | undefined
  const base = fromEnv ?? (location.port === '5174' ? 'http://localhost:5173/' : location.port === '4174' ? 'http://localhost:4173/' : '../pms/')
  return `${base}#/${view}`
}
