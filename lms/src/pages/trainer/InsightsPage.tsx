import clsx from 'clsx'
import { Flag, FlagOff } from 'lucide-react'
import { toISO } from '@pms/lib/format'
import { Button, Card } from '@pms/components/ui'
import { useToast } from '@pms/components/Toast'
import { LESSON_BY_ID, MODULES, QUESTIONS } from '../../data/curriculum'
import { KB } from '../../data/kb'
import { QUESTION_STATS } from '../../data/team'
import { href } from '../../lib/router'
import { useAcademy } from '../../store'
import { Bar, DemoNote, PageHead, Stat } from './shared'

export function InsightsPage() {
  const { p, set } = useAcademy()
  const toast = useToast()
  const rows = QUESTIONS.map((q) => {
    const [a0, c0] = QUESTION_STATS[q.id] ?? [0, 0]
    const mine = p.answers[q.id]
    const attempts = a0 + (mine?.attempts ?? 0)
    const correct = c0 + (mine?.correct ?? 0)
    return { q, attempts, rate: attempts ? correct / attempts : 1, module: MODULES.find((m) => m.quiz.includes(q.id)) }
  }).sort((a, b) => a.rate - b.rate)
  const weak = rows.filter((r) => r.rate < 0.7)
  const verified = KB.filter((a) => a.verification === 'Verified').length

  const toggleFlag = (id: string) => {
    const on = !p.flagged[id]
    set((s) => {
      const flagged = { ...s.flagged }
      if (on) flagged[id] = toISO(new Date())
      else delete flagged[id]
      return { ...s, flagged }
    })
    toast(on ? { tone: 'info', title: 'Flagged for content review', body: 'It’ll show up in the Content queue.' } : { tone: 'info', title: 'Flag removed' })
  }

  return (
    <div className="space-y-6 px-4 py-5 sm:px-8 sm:py-6">
      <PageHead title="Learning insights" sub="Where people get stuck tells us where the content is unclear. A question most people miss is usually a lesson problem, not a learner problem." />
      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        <Stat label="Questions under 70%" value={weak.length} hint="Candidates for a content fix" tone="amber" />
        <Stat label="Ticket deflection" value="31%" hint="How-to tickets from trained vs. untrained agents (sample)" tone="sage" />
        <Stat label="Content accuracy" value={`${verified}/${KB.length}`} hint={`KB articles human-verified · ${KB.length - verified} in review`} />
        <Stat label="Answers logged" value={rows.reduce((s, r) => s + r.attempts, 0)} hint="Cohort + your own attempts" />
      </div>

      <Card className="overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-1 border-b border-line px-4 py-3">
          <p className="font-semibold">Question performance</p>
          <p className="text-xs text-muted">Sorted by % correct, lowest first</p>
        </div>
        <ul className="divide-y divide-line">
          {rows.map(({ q, attempts, rate, module }) => {
            const tone = rate < 0.6 ? 'rose' : rate < 0.7 ? 'amber' : 'sage'
            const flagged = p.flagged[q.id]
            return (
              <li key={q.id} className="grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-2 px-4 py-3 md:grid-cols-[1fr_180px_auto] md:gap-6">
                <div className="min-w-0">
                  <p className="text-sm font-medium">{q.prompt}</p>
                  <p className="mt-0.5 text-xs text-muted">
                    <span className="font-mono">{q.id}</span> · {module?.title} · teaches in{' '}
                    <a className="text-mist-700 hover:underline" href={href({ name: 'lesson', id: q.lessonId })}>{LESSON_BY_ID[q.lessonId].title}</a>
                  </p>
                </div>
                <div className="col-span-2 row-start-2 md:col-span-1 md:row-start-auto">
                  <div className="mb-1 flex justify-between text-xs">
                    <span className={clsx('font-semibold tabular-nums', tone === 'rose' ? 'text-rose-700' : tone === 'amber' ? 'text-amber-700' : 'text-sage-700')}>{Math.round(rate * 100)}% correct</span>
                    <span className="tabular-nums text-muted">n={attempts}</span>
                  </div>
                  <Bar value={rate} tone={tone} />
                </div>
                <Button className="col-start-2 row-start-1 md:col-start-auto md:row-start-auto" size="sm" variant={flagged ? 'secondary' : 'ghost'} onClick={() => toggleFlag(q.id)}>
                  {flagged ? <><FlagOff className="size-3.5" /> Flagged</> : <><Flag className="size-3.5" /> Flag</>}
                </Button>
              </li>
            )
          })}
        </ul>
      </Card>
      <DemoNote>Cohort numbers are sample data; your own quiz answers are added on top as you take quizzes. Ticket deflection would come from the support desk tagged by agent cohort.</DemoNote>
    </div>
  )
}
