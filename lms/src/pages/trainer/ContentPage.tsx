import clsx from 'clsx'
import { format, parseISO } from 'date-fns'
import { Bot, Check, ExternalLink, Flag, GitPullRequestArrow, MessageSquareWarning, Sparkles } from 'lucide-react'
import { useState } from 'react'
import { toISO } from '@pms/lib/format'
import { Button, Card } from '@pms/components/ui'
import { useToast } from '@pms/components/Toast'
import { LESSONS, LESSON_BY_ID, QUESTION_BY_ID } from '../../data/curriculum'
import { KB } from '../../data/kb'
import { DRAFTS, type Draft } from '../../data/team'
import { Rich } from '../../lesson/Blocks'
import { href } from '../../lib/router'
import { useAcademy } from '../../store'
import { VerifyChip } from '../../components/bits'
import { PageHead } from './shared'

const citing = (kbId: string) => LESSONS.filter((l) => l.kb.includes(kbId))

function DraftCard({ d }: { d: Draft }) {
  const { p, set } = useAcademy()
  const toast = useToast()
  const [checks, setChecks] = useState<boolean[]>(() => d.checks.map(() => false))
  const [note, setNote] = useState('')
  const [asking, setAsking] = useState(false)
  const review = p.reviews[d.id]
  const allChecked = checks.every(Boolean)

  const decide = (status: 'approved' | 'changes') => {
    set((s) => ({ ...s, reviews: { ...s.reviews, [d.id]: { status, note: note.trim(), at: toISO(new Date()) } } }))
    toast(status === 'approved'
      ? { tone: 'success', title: 'Approved and published', body: `${d.target} · marked Verified with your name on it.` }
      : { tone: 'info', title: 'Sent back with notes', body: 'The draft goes back to the queue with your feedback.' })
  }

  return (
    <Card className={clsx('p-5', review && 'opacity-80')}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-mist-100 px-2 py-0.5 text-xs font-medium text-mist-700">{d.kind}</span>
            <span className="flex items-center gap-1 text-xs text-muted"><Bot className="size-3.5" /> AI draft · {Math.round(d.confidence * 100)}% confidence</span>
          </div>
          <p className="mt-2 font-semibold">{d.target}</p>
          <p className="flex items-center gap-1 text-xs text-muted"><GitPullRequestArrow className="size-3.5" /> {d.trigger}</p>
        </div>
        {review && (
          <span className={clsx('rounded-full px-2.5 py-1 text-xs font-medium', review.status === 'approved' ? 'bg-sage-100 text-sage-700' : 'bg-amber-100 text-amber-800')}>
            {review.status === 'approved' ? 'Approved' : 'Changes requested'} · {format(parseISO(review.at), 'MMM d')}
          </span>
        )}
      </div>

      <div className={clsx('mt-4 grid gap-3', d.before && 'md:grid-cols-2')}>
        {d.before && (
          <div className="rounded-xl bg-rose-50/60 p-3 text-sm">
            <p className="mb-1 text-[11px] font-semibold uppercase tracking-wider text-rose-700">Current</p>
            <p className="text-ink/80 line-through decoration-rose-300"><Rich text={d.before} /></p>
          </div>
        )}
        <div className="rounded-xl bg-sage-50 p-3 text-sm">
          <p className="mb-1 text-[11px] font-semibold uppercase tracking-wider text-sage-700">Proposed</p>
          <p className="whitespace-pre-line"><Rich text={d.after} /></p>
        </div>
      </div>

      {review ? (
        review.note && <p className="mt-3 rounded-lg bg-paper px-3 py-2 text-sm text-muted">“{review.note}”</p>
      ) : (
        <>
          <div className="mt-4 rounded-xl border border-line p-3">
            <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted">Human verification · required to publish</p>
            <ul className="space-y-1.5">
              {d.checks.map((c, i) => (
                <li key={c}>
                  <label className="flex cursor-pointer items-center gap-2 text-sm">
                    <input type="checkbox" className="size-4 accent-sage-600" checked={checks[i]} onChange={() => setChecks((xs) => xs.map((x, j) => (j === i ? !x : x)))} />
                    <span className={clsx(checks[i] && 'text-muted line-through')}>{c}</span>
                  </label>
                </li>
              ))}
            </ul>
          </div>
          {asking && (
            <textarea autoFocus value={note} onChange={(e) => setNote(e.target.value)} rows={2} placeholder="What needs to change? (required)"
              className="mt-3 w-full rounded-lg border border-line bg-white px-3 py-2 text-sm outline-none focus:border-mist-400 focus:ring-2 focus:ring-mist-100" />
          )}
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <Button variant="sage" size="sm" disabled={!allChecked} onClick={() => decide('approved')} title={allChecked ? '' : 'Tick every check first'}>
              <Check className="size-3.5" /> Approve & publish
            </Button>
            {asking
              ? <Button size="sm" disabled={!note.trim()} onClick={() => decide('changes')}>Send back</Button>
              : <Button size="sm" variant="ghost" onClick={() => setAsking(true)}><MessageSquareWarning className="size-3.5" /> Request changes</Button>}
            {!allChecked && <span className="ml-auto text-xs text-muted">{checks.filter(Boolean).length}/{checks.length} checks done</span>}
          </div>
        </>
      )}
    </Card>
  )
}

export function ContentPage() {
  const { p } = useAcademy()
  const pending = DRAFTS.filter((d) => !p.reviews[d.id]).length
  const flagged = Object.entries(p.flagged)
  const impacted = citing('TWKB-1')

  return (
    <div className="space-y-6 px-4 py-5 sm:px-8 sm:py-6">
      <PageHead
        title="Content operations"
        sub="AI drafts the first pass from release tickets, quiz data and the translation queue. A person checks every draft before it reaches a learner. Standardize the repeatable, personalize the meaningful."
      />

      <div className="grid grid-cols-[minmax(0,1fr)] gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
        <section className="space-y-4">
          <div className="flex items-center gap-2">
            <Sparkles className="size-4 text-mist-600" />
            <h2 className="font-semibold">AI review queue</h2>
            <span className="rounded-full bg-mist-100 px-2 text-xs font-medium text-mist-700">{pending} waiting</span>
          </div>
          {DRAFTS.map((d) => <DraftCard key={d.id} d={d} />)}
        </section>

        <aside className="space-y-4">
          <Card className="p-4">
            <p className="flex items-center gap-1.5 text-sm font-semibold"><GitPullRequestArrow className="size-4 text-mist-600" /> Release impact</p>
            <p className="mt-1 text-xs text-muted">PMS-111 · Edit stay dates (v1.1) changes TWKB-1. These lessons cite it and need a review before release:</p>
            <ul className="mt-2 space-y-1 text-sm">
              {impacted.map((l) => (
                <li key={l.id}><a className="text-mist-700 hover:underline" href={href({ name: 'lesson', id: l.id })}>{l.title}</a></li>
              ))}
            </ul>
          </Card>

          <Card className="p-4">
            <p className="flex items-center gap-1.5 text-sm font-semibold"><Flag className="size-4 text-amber-600" /> Flagged questions</p>
            {flagged.length === 0 ? (
              <p className="mt-1 text-xs text-muted">Nothing flagged. Flag weak questions from Insights.</p>
            ) : (
              <ul className="mt-2 space-y-2 text-sm">
                {flagged.map(([id, date]) => (
                  <li key={id}>
                    <p className="line-clamp-2">{QUESTION_BY_ID[id]?.prompt}</p>
                    <p className="text-xs text-muted">{id} · flagged {format(parseISO(date), 'MMM d')} · lesson: {LESSON_BY_ID[QUESTION_BY_ID[id].lessonId].title}</p>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Card className="p-4">
            <p className="text-sm font-semibold">Knowledge Hub coverage</p>
            <p className="mt-1 text-xs text-muted">Every lesson cites its source article. Status is synced from Notion.</p>
            <ul className="mt-3 space-y-2">
              {KB.map((a) => {
                const n = citing(a.id).length
                return (
                  <li key={a.id} className="flex items-center gap-2 text-sm">
                    <a href={a.url} target="_blank" rel="noreferrer" className="flex min-w-0 flex-1 items-center gap-1 truncate hover:text-mist-700">
                      <span className="truncate">{a.title}</span> <ExternalLink className="size-3 shrink-0 text-muted" />
                    </a>
                    <span className={clsx('text-xs tabular-nums', n ? 'text-muted' : 'text-amber-700')}>{n ? `${n} lesson${n > 1 ? 's' : ''}` : 'no lesson'}</span>
                    <VerifyChip v={a.verification} />
                  </li>
                )
              })}
            </ul>
          </Card>
        </aside>
      </div>
    </div>
  )
}
