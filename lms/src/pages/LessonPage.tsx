import clsx from 'clsx'
import { ArrowLeft, ArrowRight, Check, Clock } from 'lucide-react'
import { Button } from '@pms/components/ui'
import { LESSON_BY_ID, MODULES, PATH_BY_ID } from '../data/curriculum'
import { go } from '../lib/router'
import { nextStep } from '../lib/progress'
import { BlockView } from '../lesson/Blocks'
import { useAcademy } from '../store'
import { KIND_LABEL, KbSource } from '../components/bits'

const INTERACTIVE = new Set(['check', 'order', 'scenario', 'folio', 'numeric', 'sandbox'])

export function LessonPage({ id }: { id: string }) {
  const { p, completeLesson, markPractice } = useAcademy()
  const lesson = LESSON_BY_ID[id]
  if (!lesson) return <p className="p-8">Lesson not found.</p>
  const path = PATH_BY_ID[p.pathId]
  const mod = MODULES.find((m) => path.modules.includes(m.id) && m.lessons.includes(id)) ?? MODULES.find((m) => m.lessons.includes(id))!
  const done = !!p.lessonsDone[id]
  const interactive = lesson.blocks.map((b, i) => ({ b, i })).filter((x) => INTERACTIVE.has(x.b.kind))
  const tried = interactive.filter((x) => p.practice[`${id}:${x.i}`]).length

  function finish() {
    completeLesson(id)
    // Work out what's next with this lesson counted as done.
    const after = nextStep({ ...p, lessonsDone: { ...p.lessonsDone, [id]: 'now' } }, path)
    if (after.type === 'lesson') go({ name: 'lesson', id: after.id })
    else if (after.type === 'quiz') go({ name: 'quiz', key: after.moduleId })
    else go({ name: 'path' })
  }

  return (
    <div className="grid gap-6 px-4 lg:grid-cols-[1fr_300px] lg:gap-8 py-5 sm:px-8 sm:py-6">
      <article className="min-w-0 space-y-6">
        <button onClick={() => go({ name: 'path' })} className="flex items-center gap-1 text-sm text-muted hover:text-ink"><ArrowLeft className="size-4" /> {mod.title}</button>
        <header>
          <div className="flex items-center gap-2 text-xs text-muted">
            <span className="rounded-full bg-mist-50 px-2 py-0.5 font-medium text-mist-700">{KIND_LABEL[lesson.kind]}</span>
            <span className="flex items-center gap-1"><Clock className="size-3.5" /> {lesson.minutes} min</span>
            {done && <span className="flex items-center gap-1 font-medium text-sage-700"><Check className="size-3.5" /> Completed</span>}
          </div>
          <h1 className="mt-2 font-display text-3xl font-semibold">{lesson.title}</h1>
          <p className="mt-1 text-muted">{lesson.summary}</p>
        </header>
        <div className="space-y-5">
          {lesson.blocks.map((b, i) => (
            <BlockView key={`${id}-${i}`} block={b} done={!!p.practice[`${id}:${i}`]} onAttempt={() => markPractice(`${id}:${i}`)} />
          ))}
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-white p-4">
          <p className="text-sm text-muted">
            {interactive.length > 0 ? <>You’ve tried <b className="text-ink">{tried}/{interactive.length}</b> activities{tried < interactive.length && '. Give the rest a go, they’re the best part'}.</> : 'All read? Mark it done and keep going.'}
          </p>
          <Button variant="sage" onClick={finish}>{done ? 'Next' : 'Complete & continue'} <ArrowRight className="size-4" /></Button>
        </div>
      </article>

      <aside className="sticky top-6 space-y-4 self-start">
        <div className="rounded-2xl border border-line bg-white p-4">
          <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted">{mod.title}</p>
          <ol className="space-y-1">
            {mod.lessons.map((l) => (
              <li key={l}>
                <button onClick={() => go({ name: 'lesson', id: l })} className={clsx('flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-sm', l === id ? 'bg-mist-50 font-medium text-mist-800' : 'text-ink/80 hover:bg-paper')}>
                  <span className={clsx('flex size-4 items-center justify-center rounded-full', p.lessonsDone[l] ? 'bg-sage-500 text-white' : 'ring-1 ring-line')}>{p.lessonsDone[l] && <Check className="size-2.5" />}</span>
                  {LESSON_BY_ID[l].title}
                </button>
              </li>
            ))}
            <li>
              <button onClick={() => go({ name: 'quiz', key: mod.id })} className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-sm text-sage-700 hover:bg-sage-50">
                <span className={clsx('flex size-4 items-center justify-center rounded-full', p.quizzes[mod.id]?.passedAt ? 'bg-sage-500 text-white' : 'ring-1 ring-sage-300')}>{p.quizzes[mod.id]?.passedAt && <Check className="size-2.5" />}</span>
                Module quiz
              </button>
            </li>
          </ol>
        </div>
        <KbSource ids={lesson.kb} />
      </aside>
    </div>
  )
}
