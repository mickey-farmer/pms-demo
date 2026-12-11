import clsx from 'clsx'
import { BookOpen, Check, ClipboardCheck, GraduationCap, Lock, MessagesSquare, PenTool, Repeat2 } from 'lucide-react'
import { Card } from '@pms/components/ui'
import { LESSON_BY_ID, MODULE_BY_ID, PATHS, PATH_BY_ID } from '../data/curriculum'
import { go } from '../lib/router'
import { moduleState, pathStats } from '../lib/progress'
import { useAcademy } from '../store'
import { KIND_LABEL, Medal } from '../components/bits'

const KIND_ICON = { read: BookOpen, practice: PenTool, scenario: MessagesSquare }

export function PathPage() {
  const { p, set } = useAcademy()
  const path = PATH_BY_ID[p.pathId]
  const st = pathStats(p, path)
  // Lessons used by more than one path show the shared-content marker.
  const sharedCount = (lessonId: string) => PATHS.filter((x) => x.modules.some((m) => MODULE_BY_ID[m].lessons.includes(lessonId))).length

  return (
    <div className="space-y-6 px-4 py-5 sm:px-8 sm:py-6">
      <div className="flex flex-wrap items-end justify-between gap-4 sm:gap-6">
        <div>
          <p className="text-sm text-muted">Learning path</p>
          <h1 className="font-display text-3xl font-semibold">{path.title}</h1>
          <p className="mt-1 max-w-2xl text-sm text-muted">{path.description}</p>
        </div>
        <div className="flex max-w-full overflow-x-auto rounded-lg border border-line bg-white p-0.5">
          {PATHS.map((x) => (
            <button key={x.id} onClick={() => set((s) => ({ ...s, pathId: x.id }))} className={clsx('shrink-0 whitespace-nowrap rounded-md px-3 py-1.5 text-sm', p.pathId === x.id ? 'bg-sage-100 font-medium text-sage-800' : 'text-muted hover:text-ink')}>
              {x.title}
            </button>
          ))}
        </div>
      </div>

      <div className="flex gap-6 text-sm text-muted">
        <span><b className="text-ink tabular-nums">{st.done}/{st.lessons.length}</b> lessons</span>
        <span><b className="text-ink tabular-nums">{st.modulesPassed}/{path.modules.length}</b> quizzes passed</span>
        <span><b className="text-ink tabular-nums">~{st.minutesLeft}</b> min left</span>
      </div>

      <div className="space-y-4">
        {path.modules.map((mId, i) => {
          const m = MODULE_BY_ID[mId]
          const ms = moduleState(p, mId)
          return (
            <Card key={mId} className="overflow-hidden">
              <div className="flex items-center gap-4 border-b border-line bg-paper/50 px-5 py-4">
                <Medal id={m.badge} earned={!!p.badges[m.badge]} size="md" />
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-medium text-muted">Module {i + 1}</p>
                  <h2 className="font-semibold">{m.title}</h2>
                  <p className="text-sm text-muted">{m.summary}</p>
                </div>
                <span className="text-sm tabular-nums text-muted">{ms.done}/{ms.total}</span>
              </div>
              <ul className="divide-y divide-line">
                {m.lessons.map((lId) => {
                  const l = LESSON_BY_ID[lId]
                  const done = !!p.lessonsDone[lId]
                  const Icon = KIND_ICON[l.kind]
                  const shared = sharedCount(lId)
                  return (
                    <li key={lId}>
                      <button onClick={() => go({ name: 'lesson', id: lId })} className="flex w-full items-center gap-4 px-5 py-3 text-left hover:bg-mist-50/50">
                        <span className={clsx('flex size-8 items-center justify-center rounded-full', done ? 'bg-sage-500 text-white' : 'bg-mist-50 text-mist-600')}>
                          {done ? <Check className="size-4" /> : <Icon className="size-4" />}
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-medium">{l.title}</p>
                          <p className="truncate text-xs text-muted">{l.summary}</p>
                        </div>
                        {shared > 1 && <span title={`Shared by ${shared} role paths`} className="flex items-center gap-1 rounded-full bg-paper px-2 py-0.5 text-[11px] text-muted ring-1 ring-line"><Repeat2 className="size-3" /> {shared} paths</span>}
                        <span className="whitespace-nowrap text-right text-xs text-muted">{KIND_LABEL[l.kind]} · {l.minutes}m</span>
                      </button>
                    </li>
                  )
                })}
                <li>
                  <button onClick={() => go({ name: 'quiz', key: mId })} className="flex w-full items-center gap-4 px-5 py-3 text-left hover:bg-sage-50/50">
                    <span className={clsx('flex size-8 items-center justify-center rounded-full', ms.passed ? 'bg-sage-500 text-white' : 'bg-sage-50 text-sage-700')}>
                      {ms.passed ? <Check className="size-4" /> : <ClipboardCheck className="size-4" />}
                    </span>
                    <div className="flex-1">
                      <p className="text-sm font-medium">Module quiz</p>
                      <p className="text-xs text-muted">{m.quiz.length} questions{ms.best !== undefined && ` · best ${Math.round(ms.best * 100)}%`}</p>
                    </div>
                    <span className="text-xs font-medium text-sage-700">{ms.passed ? 'Passed' : 'Earn the badge'}</span>
                  </button>
                </li>
              </ul>
            </Card>
          )
        })}

        {path.certification && (
          <Card className={clsx('flex items-center gap-5 p-5', st.certReady ? 'border-sage-300 bg-gradient-to-r from-sage-50 to-mist-50' : 'opacity-80')}>
            <span className={clsx('flex size-14 items-center justify-center rounded-2xl', st.certReady ? 'bg-white text-sage-600 shadow-sm' : 'bg-paper text-muted')}>
              {st.certReady ? <GraduationCap className="size-7" /> : <Lock className="size-6" />}
            </span>
            <div className="flex-1">
              <p className="font-semibold">{path.certification.title}</p>
              <p className="text-sm text-muted">
                {st.certified ? `Certified on ${p.certificates[path.id].date}` : st.certReady ? `${path.certification.questions.length} questions across the whole path. ${Math.round(path.certification.passMark * 100)}% to pass.` : 'Unlocks when every module quiz is passed.'}
              </p>
            </div>
            {st.certified ? (
              <button onClick={() => go({ name: 'cert', pathId: path.id })} className="rounded-lg bg-sage-600 px-4 py-2 text-sm font-medium text-white hover:bg-sage-700">View certificate</button>
            ) : (
              <button disabled={!st.certReady} onClick={() => go({ name: 'quiz', key: `cert:${path.id}` })} className="rounded-lg bg-sage-600 px-4 py-2 text-sm font-medium text-white hover:bg-sage-700 disabled:cursor-not-allowed disabled:bg-stone-300">Take the assessment</button>
            )}
          </Card>
        )}
      </div>
    </div>
  )
}
