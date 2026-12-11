import clsx from 'clsx'
import { ArrowRight, Award, CalendarClock, Clock, Sparkles } from 'lucide-react'
import { useState } from 'react'
import { Button, Card, Input } from '@pms/components/ui'
import { BADGES, LESSON_BY_ID, MODULE_BY_ID, PATHS, PATH_BY_ID } from '../data/curriculum'
import { CLINICS } from '../data/team'
import { go } from '../lib/router'
import { nextStep, pathStats } from '../lib/progress'
import { useAcademy } from '../store'
import { Medal, Ring } from '../components/bits'

export function Home() {
  const { p, set } = useAcademy()
  const path = PATH_BY_ID[p.pathId]
  const st = pathStats(p, path)
  const next = nextStep(p, path)
  const [name, setName] = useState('')
  const earned = BADGES.filter((b) => p.badges[b.id])

  const nextLabel =
    next.type === 'lesson' ? { title: LESSON_BY_ID[next.id].title, sub: `${MODULE_BY_ID[next.moduleId].title} · ${LESSON_BY_ID[next.id].minutes} min`, go: () => go({ name: 'lesson', id: next.id }) }
    : next.type === 'quiz' ? { title: `${MODULE_BY_ID[next.moduleId].title} quiz`, sub: `${MODULE_BY_ID[next.moduleId].quiz.length} questions · earn a badge`, go: () => go({ name: 'quiz', key: next.moduleId }) }
    : next.type === 'cert' ? { title: path.certification!.title, sub: `${path.certification!.questions.length} questions · ${Math.round(path.certification!.passMark * 100)}% to pass`, go: () => go({ name: 'quiz', key: `cert:${path.id}` }) }
    : { title: 'Path complete 🎉', sub: 'Review any lesson whenever you like', go: () => go({ name: 'path' }) }

  if (!p.name) {
    return (
      <div className="flex min-h-full items-center justify-center p-8">
        <Card className="pop-in w-full max-w-xl p-6 sm:p-8">
          <p className="text-sm font-medium text-sage-600">Welcome to</p>
          <h1 className="font-display text-3xl font-semibold">Front Desk Academy</h1>
          <p className="mt-2 text-muted">Short, role-based lessons for Tidewater PMS, built from the same Knowledge Hub the whole team uses. Most people finish their path in their first week.</p>
          <form className="mt-6 space-y-5" onSubmit={(e) => { e.preventDefault(); if (name.trim()) set((s) => ({ ...s, name: name.trim() })) }}>
            <label className="block">
              <span className="mb-1.5 block text-sm font-medium">Your name <span className="font-normal text-muted">(it goes on your certificate)</span></span>
              <Input autoFocus value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Jordan Rivera" />
            </label>
            <div>
              <span className="mb-1.5 block text-sm font-medium">Your role</span>
              <div className="grid gap-2 sm:grid-cols-3">
                {PATHS.map((x) => (
                  <button type="button" key={x.id} onClick={() => set((s) => ({ ...s, pathId: x.id }))} className={clsx('rounded-xl border p-3 text-left transition', p.pathId === x.id ? 'border-sage-400 bg-sage-50 ring-4 ring-sage-100' : 'border-line hover:border-sage-300')}>
                    <p className="text-sm font-semibold">{x.title}</p>
                    <p className="text-xs text-muted">{x.modules.length} modules · ~{x.hours < 1 ? `${x.hours * 60} min` : `${x.hours} h`}</p>
                  </button>
                ))}
              </div>
            </div>
            <Button variant="sage" className="w-full" disabled={!name.trim()}>Start learning <ArrowRight className="size-4" /></Button>
          </form>
        </Card>
      </div>
    )
  }

  const clinic = CLINICS[0]
  return (
    <div className="space-y-6 px-4 py-5 sm:px-8 sm:py-6">
      <div>
        <p className="text-sm text-muted">{path.title} path</p>
        <h1 className="font-display text-3xl font-semibold">Hi {p.name.split(' ')[0]} 👋</h1>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.5fr_1fr]">
        <Card className="flex flex-col items-center gap-5 text-center sm:flex-row sm:gap-6 sm:text-left bg-gradient-to-br from-white to-sage-50/60 p-6">
          <Ring value={st.pct} size={120} stroke={11}>
            <span className="text-2xl font-semibold tabular-nums">{Math.round(st.pct * 100)}%</span>
            <span className="text-[11px] text-muted">complete</span>
          </Ring>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-medium uppercase tracking-wider text-sage-600">Up next</p>
            <p className="mt-1 text-xl font-semibold">{nextLabel.title}</p>
            <p className="text-sm text-muted">{nextLabel.sub}</p>
            <div className="mt-4 flex flex-wrap items-center justify-center gap-3 sm:justify-start">
              <Button variant="sage" onClick={nextLabel.go}>{next.type === 'done' ? 'Review path' : st.done === 0 ? 'Start' : 'Continue'} <ArrowRight className="size-4" /></Button>
              <span className="flex items-center gap-1 text-xs text-muted"><Clock className="size-3.5" /> ~{st.minutesLeft} min of lessons left</span>
            </div>
          </div>
        </Card>
        <Card className="p-5">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="flex items-center gap-2 font-semibold"><Award className="size-4 text-sage-600" /> Badges</h2>
            <button onClick={() => go({ name: 'badges' })} className="text-xs font-medium text-mist-700 hover:underline">All {BADGES.length} →</button>
          </div>
          {earned.length === 0 ? (
            <p className="text-sm text-muted">Pass a module quiz to earn your first badge.</p>
          ) : (
            <div className="flex flex-wrap gap-3">{earned.map((b) => <Medal key={b.id} id={b.id} earned />)}</div>
          )}
          {st.certified && (
            <button onClick={() => go({ name: 'cert', pathId: path.id })} className="mt-4 w-full rounded-xl bg-sage-50 px-3 py-2 text-left text-sm font-medium text-sage-800 hover:bg-sage-100">🏅 View your certificate →</button>
          )}
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.5fr_1fr]">
        <Card className="p-5">
          <h2 className="mb-3 font-semibold">Your path</h2>
          <ol className="space-y-2">
            {path.modules.map((mId, i) => {
              const m = MODULE_BY_ID[mId]
              const done = m.lessons.filter((l) => p.lessonsDone[l]).length
              const passed = !!p.quizzes[mId]?.passedAt
              return (
                <li key={mId}>
                  <button onClick={() => go({ name: 'path' })} className="flex w-full items-center gap-3 rounded-xl px-2 py-2 text-left hover:bg-paper">
                    <span className={clsx('flex size-8 shrink-0 items-center justify-center rounded-full text-sm font-semibold', passed ? 'bg-sage-500 text-white' : done ? 'bg-mist-100 text-mist-700' : 'bg-paper text-muted ring-1 ring-line')}>{passed ? '✓' : i + 1}</span>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium">{m.title}</p>
                      <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-mist-50">
                        <div className="h-full rounded-full bg-sage-400 transition-all" style={{ width: `${((done + (passed ? 1 : 0)) / (m.lessons.length + 1)) * 100}%` }} />
                      </div>
                    </div>
                    <Medal id={m.badge} earned={!!p.badges[m.badge]} size="sm" />
                  </button>
                </li>
              )
            })}
          </ol>
        </Card>
        <div className="space-y-4">
          <Card className="p-5">
            <h2 className="flex items-center gap-2 font-semibold"><CalendarClock className="size-4 text-mist-600" /> Next live clinic</h2>
            <p className="mt-2 text-sm font-medium">{clinic.title}</p>
            <p className="text-sm text-muted">
              {new Date(clinic.startUTC).toLocaleString(undefined, { weekday: 'short', hour: 'numeric', minute: '2-digit', timeZoneName: 'short' })} · {clinic.minutes} min · with {clinic.host}
            </p>
            <p className="mt-2 text-xs text-muted">Live time is for real problems you bring along. The basics are covered in the lessons.</p>
          </Card>
          <Card className="flex gap-3 border-mist-200 bg-mist-50/60 p-5">
            <Sparkles className="mt-0.5 size-5 shrink-0 text-mist-600" />
            <p className="text-sm text-mist-900">Every lesson links to the Knowledge Hub article it came from. When the PMS changes, the article and the lesson are updated together.</p>
          </Card>
        </div>
      </div>
    </div>
  )
}
